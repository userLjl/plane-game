(function initWeChatShare() {
  const share = window.WECHAT_SHARE_CONFIG || {};
  if (!window.wx || typeof window.wx.ready !== "function") return;

  window.wx.ready(() => {
    const payload = {
      title: share.title || "卡通飞机大战",
      desc: share.desc || "点击链接就能玩，来试试你的最高分。",
      link: share.link || window.location.href,
      imgUrl: share.imgUrl || `${window.location.origin}/share-cover.svg`,
    };

    if (typeof window.wx.updateAppMessageShareData === "function") {
      window.wx.updateAppMessageShareData(payload);
    }
    if (typeof window.wx.updateTimelineShareData === "function") {
      window.wx.updateTimelineShareData({
        title: payload.title,
        link: payload.link,
        imgUrl: payload.imgUrl,
      });
    }
  });
})();
