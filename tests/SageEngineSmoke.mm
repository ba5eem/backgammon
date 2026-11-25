#import <Foundation/Foundation.h>
#import "../ios/Engine/SageEngine.h"
#include <algorithm>
#include <vector>

static void require(bool condition, NSString *message) {
  if (!condition) {
    fprintf(stderr, "%s\n", message.UTF8String);
    exit(1);
  }
}

static NSDictionary *analyze(SageEngine *engine, NSDictionary *request) {
  NSError *error = nil;
  NSData *input = [NSJSONSerialization dataWithJSONObject:request options:0 error:&error];
  NSString *response = [engine analyzeJSON:[[NSString alloc] initWithData:input encoding:NSUTF8StringEncoding]
                                     error:&error];
  require(response != nil, error.localizedDescription ?: @"No response from engine");
  return [NSJSONSerialization JSONObjectWithData:[response dataUsingEncoding:NSUTF8StringEncoding]
                                        options:0 error:nil];
}

int main(int argc, char *argv[]) {
  @autoreleasepool {
    require(argc == 3, @"Supply the assets directory and fixtures file");
    Class runnerClass = NSClassFromString(@"SageEngine");
    require(runnerClass != Nil, @"SageEngine needs a native implementation");

    NSURL *assets = [NSURL fileURLWithPath:@(argv[1]) isDirectory:YES];
    NSError *error = nil;
    SageEngine *missing = [[runnerClass alloc] initWithAssetsDirectory:[assets URLByAppendingPathComponent:@"absent"]
                                                               error:&error];
    require(missing == nil && [error.domain isEqual:@"Backgammon.SageEngine"] &&
            error.code == SageEngineErrorMissingAssets, @"Missing assets must have a typed error");

    error = nil;
    SageEngine *engine = [[runnerClass alloc] initWithAssetsDirectory:assets error:&error];
    require(engine != nil, error.localizedDescription ?: @"Could not load engine");

    NSData *fixtureData = [NSData dataWithContentsOfFile:@(argv[2])];
    NSArray<NSDictionary *> *fixtures = [NSJSONSerialization JSONObjectWithData:fixtureData options:0 error:nil];
    NSDictionary *opening = fixtures.firstObject[@"request"];
    NSMutableDictionary *request = [opening mutableCopy];
    request[@"id"] = @"opening";
    request[@"ply"] = @2;
    NSDictionary *result = analyze(engine, request);
    NSArray *expected = @[@0,@-2,@0,@0,@0,@2,@4,@0,@2,@0,@0,@0,@-5,@5,@0,@0,@0,@-3,@0,@-5,@0,@0,@0,@0,@2,@0];
    require([result[@"id"] isEqual:@"opening"] && [result[@"kind"] isEqual:@"checker"], @"Result must identify its request");
    require([result[@"analysis"][@"moves"][0][@"board"] isEqual:expected], @"Opening 3–1 should make the five point");
    require([analyze(engine, request)[@"analysis"] isEqual:result[@"analysis"]], @"Identical inputs should give identical analysis");

    NSMutableDictionary *cube = [opening mutableCopy];
    cube[@"id"] = @"cube";
    cube[@"ply"] = @1;
    cube[@"kind"] = @"cube";
    cube[@"away1"] = @1;
    cube[@"away2"] = @3;
    cube[@"isCrawford"] = @YES;
    NSDictionary *crawford = analyze(engine, cube)[@"analysis"];
    require(![crawford[@"should_double"] boolValue], @"The cube cannot be turned during Crawford");
    cube[@"away1"] = @5;
    cube[@"away2"] = @5;
    cube[@"isCrawford"] = @NO;
    NSDictionary *regular = analyze(engine, cube)[@"analysis"];
    require(![crawford[@"equity_dt"] isEqual:regular[@"equity_dt"]],
            @"The same board should receive different cube evaluation in different score contexts");

    error = nil;
    require([engine analyzeJSON:@"[]" error:&error] == nil && error.code == SageEngineErrorInvalidRequest,
            @"An invalid request should produce a typed error");

    for (NSDictionary *invalidFields in @[@{@"die1": @0}, @{@"die1": @YES}, @{@"isCrawford": @2}]) {
      NSMutableDictionary *invalidRequest = [request mutableCopy];
      [invalidRequest addEntriesFromDictionary:invalidFields];
      NSData *invalidData = [NSJSONSerialization dataWithJSONObject:invalidRequest options:0 error:nil];
      NSString *invalidJSON = [[NSString alloc] initWithData:invalidData encoding:NSUTF8StringEncoding];
      error = nil;
      require([engine analyzeJSON:invalidJSON error:&error] == nil && error.code == SageEngineErrorInvalidRequest,
              @"Invalid dice or Crawford values must produce an invalid request error");
    }

    for (int ply : {1, 2}) {
      for (NSDictionary *fixture in fixtures) {
        NSMutableDictionary *entry = [fixture[@"request"] mutableCopy];
        entry[@"id"] = fixture[@"name"];
        entry[@"ply"] = @(ply);
        std::vector<double> timings;
        for (int sample = 0; sample < 20; ++sample) {
          NSDictionary *response = analyze(engine, entry);
          require(response[@"analysis"] != nil, @"Fixture must yield native analysis");
          timings.push_back([response[@"elapsedMs"] doubleValue]);
        }
        std::sort(timings.begin(), timings.end());
        printf("%s | %d-ply | p50 %.3f ms | p95 %.3f ms\n",
               [fixture[@"name"] UTF8String], ply, timings[9], timings[18]);
      }
    }
    puts("PASS: local checker, match-score cube, missing assets, invalid request, four benchmark positions");
  }
}
