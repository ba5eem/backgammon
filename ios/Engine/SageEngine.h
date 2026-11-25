#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

FOUNDATION_EXPORT NSErrorDomain const SageEngineErrorDomain;

typedef NS_ERROR_ENUM(SageEngineErrorDomain, SageEngineError) {
  SageEngineErrorMissingAssets = 1,
  SageEngineErrorInvalidRequest,
  SageEngineErrorAnalysisFailed,
  SageEngineErrorAnalysisTimeout,
};

@interface SageEngine : NSObject

- (nullable instancetype)initWithAssetsDirectory:(NSURL *)directory
                                           error:(NSError **)error;

- (nullable NSString *)analyzeJSON:(NSString *)input error:(NSError **)error;

@end

NS_ASSUME_NONNULL_END
