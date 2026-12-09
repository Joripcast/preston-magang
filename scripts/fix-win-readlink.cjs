const fs = require("fs");

function normalizeErr(err) {
  if (err && err.code === "EISDIR") {
    err.code = "EINVAL";
    err.errno = -4071;
  }
  return err;
}

const origReadlink = fs.readlink;
fs.readlink = function readlink(path, options, callback) {
  if (typeof options === "function") {
    callback = options;
    return origReadlink.call(fs, path, (err, linkString) =>
      callback(normalizeErr(err), linkString)
    );
  }
  return origReadlink.call(fs, path, options, (err, linkString) =>
    callback(normalizeErr(err), linkString)
  );
};

const origReadlinkSync = fs.readlinkSync;
fs.readlinkSync = function readlinkSync(path, options) {
  try {
    return origReadlinkSync.call(fs, path, options);
  } catch (err) {
    throw normalizeErr(err);
  }
};

if (fs.promises && fs.promises.readlink) {
  const origPromisesReadlink = fs.promises.readlink;
  fs.promises.readlink = async function readlink(path, options) {
    try {
      return await origPromisesReadlink.call(fs.promises, path, options);
    } catch (err) {
      throw normalizeErr(err);
    }
  };
}
