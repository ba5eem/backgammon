#import <BackgammonEngineSpec/BackgammonEngineSpec.h>
#import <Foundation/Foundation.h>
#import <dispatch/dispatch.h>
#import <sqlite3.h>

static void rejectSQLite(RCTPromiseRejectBlock reject, NSString *operation, int status) {
  int primary = status & 0xff;
  if (primary == SQLITE_BUSY || primary == SQLITE_LOCKED) {
    reject(@"MATCH_STORAGE_BUSY", @"Local database was busy. Try again.", nil);
  } else {
    NSString *message = [NSString stringWithFormat:@"Could not %@ local storage (SQLite %d).", operation, status];
    reject(@"MATCH_STORAGE_DATABASE", message, nil);
  }
}

static bool isUninitialized(sqlite3 *database) {
  sqlite3_stmt *statement = nullptr;
  int status = sqlite3_prepare_v2(database,
      "SELECT 1 FROM sqlite_master WHERE name = 'active_match' COLLATE NOCASE",
      -1, &statement, nullptr);
  if (status == SQLITE_OK) status = sqlite3_step(statement);
  sqlite3_finalize(statement);
  return status == SQLITE_DONE;
}

@interface RCTNativeActiveMatchStorage : NSObject <NativeActiveMatchStorageSpec>
@end

@implementation RCTNativeActiveMatchStorage {
  dispatch_queue_t _queue;
}

+ (NSString *)moduleName {
  return @"NativeActiveMatchStorage";
}

- (instancetype)init {
  self = [super init];
  if (self) {
    _queue = dispatch_queue_create("com.backgammon.active-match", DISPATCH_QUEUE_SERIAL);
  }
  return self;
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params {
  return std::make_shared<facebook::react::NativeActiveMatchStorageSpecJSI>(params);
}

- (void)withDatabase:(BOOL)writing
            operation:(void (^)(sqlite3 *))operation
              resolve:(RCTPromiseResolveBlock)resolve
               reject:(RCTPromiseRejectBlock)reject {
  dispatch_async(_queue, ^{
    NSFileManager *files = NSFileManager.defaultManager;
    NSURL *directory = [files URLsForDirectory:NSApplicationSupportDirectory
                                      inDomains:NSUserDomainMask].firstObject;
    NSError *error = nil;
    if (!directory || (writing && ![files createDirectoryAtURL:directory
                                      withIntermediateDirectories:YES attributes:nil error:&error])) {
      reject(@"MATCH_STORAGE_DIRECTORY", @"Could not access the app’s local storage folder.", error);
      return;
    }

    NSURL *path = [directory URLByAppendingPathComponent:@"Backgammon.sqlite3"];
    if (!writing && ![path checkResourceIsReachableAndReturnError:&error]) {
      if ([error.domain isEqualToString:NSCocoaErrorDomain] &&
          (error.code == NSFileNoSuchFileError || error.code == NSFileReadNoSuchFileError)) {
        resolve(NSNull.null);
      } else {
        reject(@"MATCH_STORAGE_ACCESS", @"The saved career file is inaccessible. Unlock your iPhone and try again.", error);
      }
      return;
    }

    sqlite3 *database = nullptr;
    // Opening an existing database read-write lets SQLite recover a hot journal,
    // but only a save creates the file or updates its schema.
    int flags = SQLITE_OPEN_READWRITE | (writing ? SQLITE_OPEN_CREATE : 0);
    int status = sqlite3_open_v2(path.fileSystemRepresentation, &database, flags, nullptr);
    if (status == SQLITE_OK) status = sqlite3_busy_timeout(database, 1500);
    if (status == SQLITE_OK && writing) {
      status = sqlite3_exec(database,
          "CREATE TABLE IF NOT EXISTS active_match (id INTEGER PRIMARY KEY CHECK(id = 1), payload TEXT NOT NULL)",
          nullptr, nullptr, nullptr);
    }
    if (status == SQLITE_OK) {
      operation(database);
    } else {
      rejectSQLite(reject, @"open", status);
    }
    if (database) sqlite3_close(database);
  });
}

- (void)read:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject {
  [self withDatabase:NO operation:^(sqlite3 *database) {
    sqlite3_stmt *statement = nullptr;
    int status = sqlite3_prepare_v2(database,
        "SELECT payload FROM active_match WHERE id = 1", -1, &statement, nullptr);
    NSString *payload = nil;
    if (status == SQLITE_OK) {
      status = sqlite3_step(statement);
      if (status == SQLITE_ROW) {
        const unsigned char *text = sqlite3_column_text(statement, 0);
        if (text) payload = [NSString stringWithUTF8String:reinterpret_cast<const char *>(text)];
      }
    }
    sqlite3_finalize(statement);
    if (status == SQLITE_DONE || (status == SQLITE_ROW && payload) ||
        (status == SQLITE_ERROR && isUninitialized(database))) {
      resolve(payload ? (id)payload : NSNull.null);
    } else {
      if (status == SQLITE_ROW) {
        reject(@"MATCH_STORAGE_FORMAT", @"The saved career text could not be read.", nil);
      } else {
        rejectSQLite(reject, @"read", status);
      }
    }
  } resolve:resolve reject:reject];
}

- (void)write:(NSString *)payload resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject {
  [self withDatabase:YES operation:^(sqlite3 *database) {
    sqlite3_stmt *statement = nullptr;
    int status = sqlite3_prepare_v2(database,
        "INSERT OR REPLACE INTO active_match (id, payload) VALUES (1, ?)",
        -1, &statement, nullptr);
    if (status == SQLITE_OK) {
      status = sqlite3_bind_text(statement, 1, payload.UTF8String, -1, SQLITE_TRANSIENT);
    }
    if (status == SQLITE_OK) status = sqlite3_step(statement);
    int finalized = sqlite3_finalize(statement);
    if (status == SQLITE_DONE && finalized == SQLITE_OK) {
      resolve(nil);
    } else {
      rejectSQLite(reject, @"write", status == SQLITE_DONE ? finalized : status);
    }
  } resolve:resolve reject:reject];
}
@end
