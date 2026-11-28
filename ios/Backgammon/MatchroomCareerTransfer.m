#import <React/RCTBridgeModule.h>
#import <React/RCTUtils.h>
#import <UIKit/UIKit.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>

static const NSUInteger MatchroomBackupLimit = 32 * 1024 * 1024;

static void RemoveTemporaryBackup(NSURL *url) {
  dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY, 0), ^{
    [NSFileManager.defaultManager removeItemAtURL:url error:NULL];
  });
}

@interface MatchroomCareerTransfer : NSObject
    <RCTBridgeModule, UIDocumentPickerDelegate, UIAdaptivePresentationControllerDelegate>
@end

@implementation MatchroomCareerTransfer {
  BOOL _busy;
  UIDocumentPickerViewController *_picker;
  RCTPromiseResolveBlock _pickerResolve;
  RCTPromiseRejectBlock _pickerReject;
}

RCT_EXPORT_MODULE(MatchroomCareerTransfer)

+ (BOOL)requiresMainQueueSetup {
  return NO;
}

- (BOOL)beginTransfer:(RCTPromiseRejectBlock)reject {
  if (_busy) {
    reject(@"BACKUP_BUSY", @"Finish the current backup transfer first.", nil);
    return NO;
  }
  _busy = YES;
  return YES;
}

- (UIViewController *)presenter {
  UIViewController *controller = RCTPresentedViewController();
  return controller.viewIfLoaded.window && !controller.isBeingDismissed &&
      !controller.presentedViewController ? controller : nil;
}

RCT_EXPORT_METHOD(shareBackup:(NSString *)payload
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject) {
  dispatch_async(dispatch_get_main_queue(), ^{
    if (![self beginTransfer:reject]) return;
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
      NSUInteger length = [payload lengthOfBytesUsingEncoding:NSUTF8StringEncoding];
      if (length == 0 || length > MatchroomBackupLimit) {
        dispatch_async(dispatch_get_main_queue(), ^{
          self->_busy = NO;
          reject(length ? @"BACKUP_SIZE" : @"BACKUP_ENCODING",
                 length ? @"The backup exceeds 32 MiB." : @"The backup could not be encoded.",
                 nil);
        });
        return;
      }

      NSURL *file = [NSFileManager.defaultManager.temporaryDirectory
          URLByAppendingPathComponent:[NSString stringWithFormat:@"Backgammon-Career-Backup-%@.json",
                                                                  NSUUID.UUID.UUIDString]];
      NSData *data = [payload dataUsingEncoding:NSUTF8StringEncoding];
      BOOL wrote = [data writeToURL:file
                           options:NSDataWritingAtomic | NSDataWritingFileProtectionCompleteUntilFirstUserAuthentication
                             error:NULL];
      dispatch_async(dispatch_get_main_queue(), ^{
        UIViewController *controller = [self presenter];
        if (!wrote || !controller) {
          self->_busy = NO;
          RemoveTemporaryBackup(file);
          reject(wrote ? @"BACKUP_PRESENT" : @"BACKUP_WRITE",
                 wrote ? @"The share sheet could not be opened." : @"The backup file could not be created.",
                 nil);
          return;
        }

        UIActivityViewController *activity = [[UIActivityViewController alloc]
            initWithActivityItems:@[file] applicationActivities:nil];
        UIPopoverPresentationController *popover = activity.popoverPresentationController;
        if (popover) {
          UIView *view = controller.view;
          popover.sourceView = view;
          popover.sourceRect = CGRectMake(CGRectGetMidX(view.bounds), CGRectGetMidY(view.bounds), 1, 1);
        }
        activity.completionWithItemsHandler = ^(
            __unused UIActivityType type, BOOL completed, __unused NSArray *items, NSError *error) {
          dispatch_async(dispatch_get_main_queue(), ^{
            RemoveTemporaryBackup(file);
            self->_busy = NO;
            if (error) {
              reject(@"BACKUP_SHARE", @"The backup file could not be shared.", nil);
            } else {
              resolve(@(completed));
            }
          });
        };
        [controller presentViewController:activity animated:YES completion:nil];
      });
    });
  });
}

RCT_EXPORT_METHOD(pickBackup:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject) {
  dispatch_async(dispatch_get_main_queue(), ^{
    if (![self beginTransfer:reject]) return;
    UIViewController *controller = [self presenter];
    if (!controller) {
      self->_busy = NO;
      reject(@"BACKUP_PRESENT", @"The document picker could not be opened.", nil);
      return;
    }

    self->_pickerResolve = [resolve copy];
    self->_pickerReject = [reject copy];
    self->_picker = [[UIDocumentPickerViewController alloc]
        initForOpeningContentTypes:@[UTTypeJSON] asCopy:NO];
    self->_picker.delegate = self;
    self->_picker.allowsMultipleSelection = NO;
    [controller presentViewController:self->_picker animated:YES completion:nil];
    self->_picker.presentationController.delegate = self;
  });
}

- (void)documentPicker:(UIDocumentPickerViewController *)controller
    didPickDocumentsAtURLs:(NSArray<NSURL *> *)urls {
  if (_picker != controller) return;
  NSURL *file = urls.firstObject;
  if (!file) {
    [self documentPickerWasCancelled:controller];
    return;
  }
  RCTPromiseResolveBlock resolve = _pickerResolve;
  RCTPromiseRejectBlock reject = _pickerReject;
  _picker = nil;
  _pickerResolve = nil;
  _pickerReject = nil;

  BOOL scoped = [file startAccessingSecurityScopedResource];
  dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
    __block NSData *data;
    __block BOOL oversize = NO;
    NSError *coordinationError;
    NSFileCoordinator *coordinator = [[NSFileCoordinator alloc] initWithFilePresenter:nil];
    [coordinator coordinateReadingItemAtURL:file options:0 error:&coordinationError
                                  byAccessor:^(NSURL *coordinatedFile) {
      NSNumber *regular;
      if (![coordinatedFile getResourceValue:&regular forKey:NSURLIsRegularFileKey error:NULL] ||
          !regular.boolValue) return;
      NSNumber *size;
      if ([coordinatedFile getResourceValue:&size forKey:NSURLFileSizeKey error:NULL] &&
          size.unsignedLongLongValue > MatchroomBackupLimit) {
        oversize = YES;
        return;
      }
      NSFileHandle *handle = [NSFileHandle fileHandleForReadingFromURL:coordinatedFile error:NULL];
      data = [handle readDataUpToLength:MatchroomBackupLimit + 1 error:NULL];
      [handle closeAndReturnError:NULL];
    }];
    if (scoped) [file stopAccessingSecurityScopedResource];
    oversize = oversize || data.length > MatchroomBackupLimit;
    NSString *contents = data.length > 0 && !oversize
        ? [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding] : nil;
    dispatch_async(dispatch_get_main_queue(), ^{
      self->_busy = NO;
      if (contents) {
        resolve(contents);
      } else if (coordinationError.code == NSUserCancelledError &&
                 [coordinationError.domain isEqualToString:NSCocoaErrorDomain]) {
        resolve(NSNull.null);
      } else {
        reject(oversize ? @"BACKUP_SIZE" : @"BACKUP_READ",
               oversize ? @"The backup exceeds 32 MiB." : @"The backup file could not be read as UTF-8.",
               nil);
      }
    });
  });
}

- (void)documentPickerWasCancelled:(UIDocumentPickerViewController *)controller {
  if (_picker != controller) return;
  RCTPromiseResolveBlock resolve = _pickerResolve;
  _picker = nil;
  _pickerResolve = nil;
  _pickerReject = nil;
  _busy = NO;
  resolve(NSNull.null);
}

- (void)presentationControllerDidDismiss:(UIPresentationController *)controller {
  if (_picker && controller.presentedViewController == _picker) {
    [self documentPickerWasCancelled:_picker];
  }
}

@end
