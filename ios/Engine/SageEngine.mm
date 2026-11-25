#import "SageEngine.h"
#include "bgbot/mobile.h"
#include <cmath>
#include <cstring>
#include <limits>
#include <memory>
#include <vector>

NSErrorDomain const SageEngineErrorDomain = @"Backgammon.SageEngine";

static void setError(NSError **error, SageEngineError code, NSString *message) {
  if (error) {
    *error = [NSError errorWithDomain:SageEngineErrorDomain code:code
                            userInfo:@{NSLocalizedDescriptionKey: message}];
  }
}

static NSString *engineMessage(NSString *fallback) {
  const char *message = bgsage_mobile_last_error();
  return message && message[0] ? @(message) : fallback;
}

static bool readInt(id raw, int &value) {
  if (![raw isKindOfClass:NSNumber.class] ||
      CFGetTypeID((__bridge CFTypeRef)raw) == CFBooleanGetTypeID()) {
    return false;
  }
  const double number = [raw doubleValue];
  if (!std::isfinite(number) || std::trunc(number) != number ||
      number < std::numeric_limits<int>::min() || number > std::numeric_limits<int>::max()) {
    return false;
  }
  value = static_cast<int>(number);
  return true;
}

struct SageHandleDeleter {
  void operator()(BgsageMobileEngine *engine) const { bgsage_mobile_destroy(engine); }
};

@implementation SageEngine {
  std::unique_ptr<BgsageMobileEngine, SageHandleDeleter> _handle;
}

- (instancetype)initWithAssetsDirectory:(NSURL *)directory error:(NSError **)error {
  self = [super init];
  if (!self) return nil;
  NSData *data = [NSData dataWithContentsOfURL:[directory URLByAppendingPathComponent:@"manifest.json"]];
  id manifest = data ? [NSJSONSerialization JSONObjectWithData:data options:0 error:nil] : nil;
  if (![manifest isKindOfClass:NSDictionary.class] ||
      ![manifest[@"strategy"] isKindOfClass:NSString.class] ||
      ![manifest[@"bearoff"] isKindOfClass:NSString.class] ||
      ![manifest[@"models"] isKindOfClass:NSArray.class]) {
    setError(error, SageEngineErrorMissingAssets, @"Open Sage asset manifest is unavailable");
    return nil;
  }

  NSMutableArray<NSString *> *modelPaths = [NSMutableArray new];
  std::vector<int> hiddenSizes;
  for (id model in manifest[@"models"]) {
    int hiddenSize = 0;
    if (![model isKindOfClass:NSDictionary.class] ||
        ![model[@"file"] isKindOfClass:NSString.class] ||
        !readInt(model[@"hiddenSize"], hiddenSize)) {
      setError(error, SageEngineErrorMissingAssets, @"Open Sage model manifest is invalid");
      return nil;
    }
    NSString *path = [directory URLByAppendingPathComponent:model[@"file"]].path;
    if (![NSFileManager.defaultManager isReadableFileAtPath:path]) {
      setError(error, SageEngineErrorMissingAssets, @"An Open Sage model file is missing");
      return nil;
    }
    [modelPaths addObject:path];
    hiddenSizes.push_back(hiddenSize);
  }
  NSString *bearoff = [directory URLByAppendingPathComponent:manifest[@"bearoff"]].path;
  std::vector<const char *> paths;
  for (NSString *path in modelPaths) paths.push_back(path.fileSystemRepresentation);
  NSString *strategy = manifest[@"strategy"];
  _handle.reset(bgsage_mobile_create(strategy.UTF8String, paths.data(), hiddenSizes.data(),
                                     static_cast<int>(paths.size()), bearoff.fileSystemRepresentation));
  if (!_handle) {
    setError(error, SageEngineErrorMissingAssets, engineMessage(@"Open Sage assets could not be loaded"));
    return nil;
  }
  return self;
}

- (NSString *)analyzeJSON:(NSString *)input error:(NSError **)error {
  const double started = NSProcessInfo.processInfo.systemUptime;
  id request = [NSJSONSerialization JSONObjectWithData:[input dataUsingEncoding:NSUTF8StringEncoding]
                                               options:0 error:nil];
  if (![request isKindOfClass:NSDictionary.class]) {
    setError(error, SageEngineErrorInvalidRequest, @"Expected an analysis request object");
    return nil;
  }

  id kind = request[@"kind"];
  id identifier = request[@"id"];
  id board = request[@"board"];
  id crawford = request[@"isCrawford"];
  const bool checker = [kind isEqual:@"checker"];
  BgsageMobileRequest native{};
  native.budget_ms = 1000;
  if ((!checker && ![kind isEqual:@"cube"]) ||
      ![identifier isKindOfClass:NSString.class] || [identifier length] == 0 ||
      ![board isKindOfClass:NSArray.class] || [board count] != 26 ||
      !readInt(request[@"ply"], native.ply) ||
      !readInt(request[@"cubeValue"], native.cube_value) ||
      !readInt(request[@"cubeOwner"], native.cube_owner) ||
      !readInt(request[@"away1"], native.away1) ||
      !readInt(request[@"away2"], native.away2) ||
      !crawford || CFGetTypeID((__bridge CFTypeRef)crawford) != CFBooleanGetTypeID() ||
      (checker && (!readInt(request[@"die1"], native.die1) || !readInt(request[@"die2"], native.die2)))) {
    setError(error, SageEngineErrorInvalidRequest, @"The analysis request is missing a valid field");
    return nil;
  }
  native.is_crawford = [crawford boolValue];
  for (NSUInteger index = 0; index < 26; ++index) {
    if (!readInt(board[index], native.board[index])) {
      setError(error, SageEngineErrorInvalidRequest, @"The board must have 26 integer entries");
      return nil;
    }
  }

  std::unique_ptr<char, decltype(&bgsage_mobile_free)> result(
      bgsage_mobile_analyze(_handle.get(), checker ? 0 : 1, &native), &bgsage_mobile_free);
  if (!result) {
    NSString *message = engineMessage(@"Open Sage analysis failed");
    SageEngineError code = SageEngineErrorAnalysisFailed;
    // These are the input validation errors from the pinned mobile API.
    if ([@[@"unsupported request", @"invalid bar", @"invalid checker count",
           @"invalid or terminal board"] containsObject:message]) {
      code = SageEngineErrorInvalidRequest;
    } else if ([message isEqualToString:@"native budget exceeded"]) {
      code = SageEngineErrorAnalysisTimeout;
    }
    setError(error, code, message);
    return nil;
  }
  NSData *analysisJSON = [NSData dataWithBytes:result.get() length:strlen(result.get())];
  id analysis = [NSJSONSerialization JSONObjectWithData:analysisJSON options:0 error:nil];
  if (![analysis isKindOfClass:NSDictionary.class]) {
    setError(error, SageEngineErrorAnalysisFailed, @"Open Sage returned invalid analysis data");
    return nil;
  }
  double elapsed = (NSProcessInfo.processInfo.systemUptime - started) * 1000;
  NSData *envelope = [NSJSONSerialization dataWithJSONObject:@{
    @"id": identifier, @"kind": kind, @"elapsedMs": @(elapsed), @"analysis": analysis
  } options:0 error:error];
  return envelope ? [[NSString alloc] initWithData:envelope encoding:NSUTF8StringEncoding] : nil;
}

@end
