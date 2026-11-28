// 203.0.113.9 -> 203.0.113.x   (IPv6 keeps only its first groups)
export const maskIp = (ip) => {
  if (!ip) return null;
  const v4 = ip.replace(/^::ffff:/, "");
  if (v4 === "::1" || v4 === "127.0.0.1") return "localhost";
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v4)) return `${v4.split(".").slice(0, 3).join(".")}.x`;
  if (ip.includes(":")) return `${ip.split(":").slice(0, 3).join(":")}:…`;
  return null;
};