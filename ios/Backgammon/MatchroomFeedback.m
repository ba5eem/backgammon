#import <AVFoundation/AVFoundation.h>
#import <React/RCTBridgeModule.h>
#import <UIKit/UIKit.h>
#import <math.h>

static NSData *FeedbackSound(NSInteger sound) {
  const uint32_t rate = 16000;
  const uint32_t frames = sound == 2 ? 3200 : 960;
  const uint32_t bytes = frames * sizeof(int16_t);
  const uint32_t riffSize = 36 + bytes;
  const uint32_t formatSize = 16;
  const uint32_t byteRate = rate * sizeof(int16_t);
  const uint16_t one = 1, width = sizeof(int16_t), bits = 16;
  NSMutableData *data = [NSMutableData dataWithCapacity:44 + bytes];
  [data appendBytes:"RIFF" length:4];
  [data appendBytes:&riffSize length:4];
  [data appendBytes:"WAVEfmt " length:8];
  [data appendBytes:&formatSize length:4];
  [data appendBytes:&one length:2];
  [data appendBytes:&one length:2];
  [data appendBytes:&rate length:4];
  [data appendBytes:&byteRate length:4];
  [data appendBytes:&width length:2];
  [data appendBytes:&bits length:2];
  [data appendBytes:"data" length:4];
  [data appendBytes:&bytes length:4];
  int16_t samples[3200];
  for (uint32_t index = 0; index < frames; ++index) {
    double t = (double)index / rate;
    double envelope = fmin(1.0, index / 32.0) * pow(1.0 - (double)index / frames, 3.0);
    double pitch = sound == 0 ? 430 : sound == 1 ? 255 : 620;
    double wave = sin(2 * M_PI * pitch * t) + 0.28 * sin(2 * M_PI * pitch * 2.71 * t);
    samples[index] = (int16_t)(4000 * envelope * wave);
  }
  [data appendBytes:samples length:bytes];
  return data;
}

@interface MatchroomFeedback : NSObject <RCTBridgeModule>
@end

@implementation MatchroomFeedback {
  NSMutableDictionary<NSNumber *, AVAudioPlayer *> *_players;
}

RCT_EXPORT_MODULE(MatchroomFeedback)

+ (BOOL)requiresMainQueueSetup {
  return NO;
}

RCT_EXPORT_METHOD(play:(NSInteger)sound audio:(BOOL)audio haptics:(BOOL)haptics) {
  if (sound < 0 || sound > 2) return;
  dispatch_async(dispatch_get_main_queue(), ^{
    if (haptics) {
      UIImpactFeedbackGenerator *feedback = [[UIImpactFeedbackGenerator alloc]
          initWithStyle:sound == 2 ? UIImpactFeedbackStyleMedium : UIImpactFeedbackStyleLight];
      [feedback impactOccurred];
    }
    if (!audio) return;
    AVAudioSession *session = AVAudioSession.sharedInstance;
    if (![session setCategory:AVAudioSessionCategoryAmbient error:nil]) return;
    if (!self->_players) self->_players = [NSMutableDictionary new];
    NSNumber *key = @(sound);
    AVAudioPlayer *player = self->_players[key];
    if (!player) {
      player = [[AVAudioPlayer alloc] initWithData:FeedbackSound(sound) error:nil];
      if (!player) return;
      self->_players[key] = player;
    }
    player.currentTime = 0;
    [player play];
  });
}

@end
