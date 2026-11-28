#import <React/RCTBridgeModule.h>
#import <React/RCTUtils.h>
#import <UIKit/UIKit.h>
#import <PhotosUI/PhotosUI.h>
#import <ImageIO/ImageIO.h>
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>

static NSData *ProfileThumbnail(NSURL *url) {
  if (!url) return nil;
  CGImageSourceRef source = CGImageSourceCreateWithURL((__bridge CFURLRef)url, NULL);
  if (!source) return nil;
  NSDictionary *options = @{
    (__bridge NSString *)kCGImageSourceCreateThumbnailFromImageAlways: @YES,
    (__bridge NSString *)kCGImageSourceCreateThumbnailWithTransform: @YES,
    (__bridge NSString *)kCGImageSourceThumbnailMaxPixelSize: @192
  };
  CGImageRef thumbnail =
      CGImageSourceCreateThumbnailAtIndex(source, 0, (__bridge CFDictionaryRef)options);
  CFRelease(source);
  if (!thumbnail) return nil;
  UIImage *image = [UIImage imageWithCGImage:thumbnail];
  CGImageRelease(thumbnail);
  NSData *jpeg = UIImageJPEGRepresentation(image, 0.76);
  if (jpeg.length > 24000) jpeg = UIImageJPEGRepresentation(image, 0.45);
  return jpeg.length <= 24000 ? jpeg : nil;
}

@interface MatchroomProfilePhoto : NSObject <RCTBridgeModule, PHPickerViewControllerDelegate>
@end

@implementation MatchroomProfilePhoto {
  RCTPromiseResolveBlock _resolve;
  RCTPromiseRejectBlock _reject;
}

RCT_EXPORT_MODULE(MatchroomProfilePhoto)

+ (BOOL)requiresMainQueueSetup {
  return NO;
}

RCT_EXPORT_METHOD(choose:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject) {
  dispatch_async(dispatch_get_main_queue(), ^{
    UIViewController *presenter = RCTPresentedViewController();
    if (self->_resolve || !presenter.viewIfLoaded.window || presenter.isBeingDismissed ||
        presenter.presentedViewController) {
      reject(@"PROFILE_PHOTO_BUSY", @"The photo picker could not be opened.", nil);
      return;
    }

    PHPickerConfiguration *configuration = [PHPickerConfiguration new];
    configuration.filter = PHPickerFilter.imagesFilter;
    configuration.selectionLimit = 1;
    configuration.preferredAssetRepresentationMode =
        PHPickerConfigurationAssetRepresentationModeCurrent;
    PHPickerViewController *picker =
        [[PHPickerViewController alloc] initWithConfiguration:configuration];
    picker.delegate = self;
    picker.modalInPresentation = YES;
    self->_resolve = [resolve copy];
    self->_reject = [reject copy];
    [presenter presentViewController:picker animated:YES completion:nil];
  });
}

- (void)picker:(PHPickerViewController *)picker
    didFinishPicking:(NSArray<PHPickerResult *> *)results {
  if (!_resolve) return;
  NSItemProvider *provider = results.firstObject.itemProvider;
  [picker dismissViewControllerAnimated:YES completion:^{
    if (!provider) {
      [self completeWithPhoto:nil error:nil cancelled:YES];
      return;
    }
    NSString *imageType = nil;
    for (NSString *identifier in provider.registeredTypeIdentifiers) {
      if ([[UTType typeWithIdentifier:identifier] conformsToType:UTTypeImage]) {
        imageType = identifier;
        break;
      }
    }
    if (!imageType) {
      [self completeWithPhoto:nil error:nil cancelled:NO];
      return;
    }
    [provider loadFileRepresentationForTypeIdentifier:imageType
        completionHandler:^(NSURL *url, NSError *error) {
      // The temporary item-provider URL is only valid during this callback.
      NSData *jpeg = ProfileThumbnail(url);
      NSString *photo = [jpeg base64EncodedStringWithOptions:0];
      dispatch_async(dispatch_get_main_queue(), ^{
        [self completeWithPhoto:photo error:error cancelled:NO];
      });
    }];
  }];
}

- (void)completeWithPhoto:(NSString *)photo error:(NSError *)error cancelled:(BOOL)cancelled {
  RCTPromiseResolveBlock resolve = _resolve;
  RCTPromiseRejectBlock reject = _reject;
  _resolve = nil;
  _reject = nil;
  if (cancelled) resolve(NSNull.null);
  else if (photo.length > 0) resolve(photo);
  else reject(@"PROFILE_PHOTO_READ", @"The selected image could not be opened.", error);
}

@end
