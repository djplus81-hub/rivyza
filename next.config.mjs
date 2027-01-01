// Legacy bookmarks and old cached clients continue to find gift assets.
import {GIFT_ASSET_BASE} from './app/giftStorage.mjs';
export default {
  async redirects() {
    return [{source:'/gifts/:path*',destination:GIFT_ASSET_BASE+':path*',permanent:false}];
  },
};
