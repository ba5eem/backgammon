#include "bgbot/mobile.h"

#include <algorithm>
#include <iterator>

#include "assets.inc"

extern "C" {
BgsageMobileEngine* sage_web_create() {
    return bgsage_mobile_create(strategy, paths, hidden_sizes, std::size(paths), bearoff);
}

char* sage_web_analyze(BgsageMobileEngine* engine, const int* board, int kind,
                       int die1, int die2, int ply, int cube_value, int cube_owner,
                       int away1, int away2, int crawford, int budget_ms) {
    BgsageMobileRequest request{};
    std::copy_n(board, 26, request.board);
    request.die1 = die1;
    request.die2 = die2;
    request.ply = ply;
    request.cube_value = cube_value;
    request.cube_owner = cube_owner;
    request.away1 = away1;
    request.away2 = away2;
    request.is_crawford = crawford;
    request.budget_ms = budget_ms;
    return bgsage_mobile_analyze(engine, kind, &request);
}
}
