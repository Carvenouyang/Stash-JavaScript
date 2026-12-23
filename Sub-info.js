/*
 * Stash 通用订阅信息 Tile 脚本（定稿版：蓝色铃铛 + 10颗圆点已用黑⚫/未用蓝🔵 + 7空格）
 * 支持 argument 传入：url、title、icon、color
 */
function getArgs() {
  return Object.fromEntries(
    ($argument || "")
      .split("&")
      .map((item) => item.split("="))
      .filter(([k]) => k)
      .map(([k, ...v]) => [k, decodeURIComponent(v.join("="))])
  );
}

function bytesToSize(bytes) {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB", "PB", "EB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  return (bytes / Math.pow(k, i)).toFixed(2) + " " + sizes[i];
}

function formatDate(ts) {
  if (!ts) return "长期有效";
  const d = new Date(ts * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function makeBar(ratio, len = 10) {
  const filled = Math.max(0, Math.min(len, Math.round(ratio * len)));
  return "⚫".repeat(filled) + "🔵".repeat(len - filled);
}

const args = getArgs();
const targetUrl = args.url;
const cardTitle = args.title || "订阅信息";
const defaultIcon = args.icon || "bell.fill";
const defaultColor = args.color || "#007AFF";

if (!targetUrl || !targetUrl.startsWith("http")) {
  $done({
    title: cardTitle,
    content: "请在覆写 argument 中填入有效订阅链接",
    icon: "exclamationmark.triangle.fill",
    backgroundColor: "#7F8C8D",
  });
} else {
  $httpClient.head(
    {
      url: targetUrl,
      headers: { "User-Agent": "ClashForAndroid/2.5.12" },
    },
    (err, resp) => {
      if (err || !resp || !resp.headers) {
        $done({
          title: cardTitle,
          content: "获取失败，请检查链接或网络",
          icon: "xmark.circle.fill",
          backgroundColor: "#C0392B",
        });
        return;
      }

      const rawHeader =
        resp.headers["subscription-userinfo"] ||
        resp.headers["Subscription-Userinfo"] ||
        "";

      if (!rawHeader) {
        $done({
          title: cardTitle,
          content: "该链接未返回流量信息头",
          icon: "info.circle.fill",
          backgroundColor: defaultColor,
        });
        return;
      }

      const info = {};
      rawHeader.split(";").forEach((part) => {
        const [k, v] = part.trim().split("=");
        if (k && v) info[k] = Number(v);
      });

      const used = (info.upload || 0) + (info.download || 0);
      const total = info.total || 0;
      const ratio = total > 0 ? used / total : 0;
      const pct = total > 0 ? (ratio * 100).toFixed(1) + "%" : "-";
      const expire = formatDate(info.expire);

      $done({
        title: cardTitle,
        content: `已用 ${bytesToSize(used)} / ${bytesToSize(total)}（${pct}）\n${makeBar(ratio)}          到期 ${expire}`,
        icon: defaultIcon,
        backgroundColor: defaultColor,
      });
    }
  );
}
