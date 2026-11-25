#import <BackgammonEngineSpec/BackgammonEngineSpec.h>
#import <BackgammonSage/SageEngine.h>
#import <dispatch/dispatch.h>

@interface RCTNativeBackgammonEngine : NSObject <NativeBackgammonEngineSpec>
@end

@implementation RCTNativeBackgammonEngine {
  dispatch_queue_t _engineQueue;
  SageEngine *_engine;
}

+ (NSString *)moduleName {
  return @"NativeBackgammonEngine";
}

- (instancetype)init {
  self = [super init];
  if (self) {
    _engineQueue = dispatch_queue_create("com.backgammon.sage", DISPATCH_QUEUE_SERIAL);
  }
  return self;
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params {
  return std::make_shared<facebook::react::NativeBackgammonEngineSpecJSI>(params);
}

- (void)analyze:(NSString *)requestJSON
        resolve:(RCTPromiseResolveBlock)resolve
         reject:(RCTPromiseRejectBlock)reject {
  dispatch_async(_engineQueue, ^{
    NSError *error = nil;
    if (!self->_engine) {
      NSURL *directory = [NSBundle.mainBundle URLForResource:@"BackgammonSageAssets"
                                              withExtension:@"bundle"];
      if (!directory) {
        reject(@"MISSING_ASSETS", @"The Open Sage resource bundle is missing", nil);
        return;
      }
      self->_engine = [[SageEngine alloc] initWithAssetsDirectory:directory error:&error];
      if (!self->_engine) {
        reject(@"MISSING_ASSETS", error.localizedDescription, error);
        return;
      }
    }
    NSString *response = [self->_engine analyzeJSON:requestJSON error:&error];
    if (response) {
      resolve(response);
    } else {
      NSString *code = @"ANALYSIS_FAILED";
      if (error.code == SageEngineErrorInvalidRequest) code = @"INVALID_REQUEST";
      if (error.code == SageEngineErrorAnalysisTimeout) code = @"ANALYSIS_TIMEOUT";
      reject(code, error.localizedDescription, error);
    }
  });
}

@end
