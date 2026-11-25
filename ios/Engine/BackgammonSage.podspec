Pod::Spec.new do |s|
  s.name = 'BackgammonSage'
  s.version = '2.1.20261122'
  s.summary = 'Local Open Sage engine and bundled model assets.'
  s.homepage = 'https://github.com/markbgsage/bgsage'
  s.license = { :type => 'MPL-2.0', :file => 'vendor/LICENSE' }
  s.author = 'Mark Higgins'
  s.source = { :git => 'https://github.com/markbgsage/bgsage.git', :commit => '3cf670978b08f7caff3422865d47429a761523f5' }
  s.ios.deployment_target = '15.1'

  core = %w[board moves strategy pubeval game benchmark encoding neural_net training
            multipy rollout cube cube_eval match_equity bearoff mobile]
  s.source_files = ['SageEngine.{h,mm}', 'vendor/cpp/include/bgbot/*.h'] +
                   core.map { |name| "vendor/cpp/src/#{name}.cpp" }
  s.public_header_files = 'SageEngine.h'
  s.resource_bundles = { 'BackgammonSageAssets' => ['assets/*'] }
  s.compiler_flags = '-DNOMINMAX'
  s.pod_target_xcconfig = {
    'CLANG_CXX_LANGUAGE_STANDARD' => 'c++17',
    'GCC_OPTIMIZATION_LEVEL' => '3',
    'OTHER_CPLUSPLUSFLAGS[arch=x86_64]' => '$(inherited) -mavx2 -mfma',
    'HEADER_SEARCH_PATHS' => '"$(PODS_TARGET_SRCROOT)/vendor/cpp/include"'
  }
end
