/* 이 작업 환경에는 /etc/hosts 가 없어 localhost 이름 해석이 실패한다.
   vitest 가 내부적으로 localhost 를 조회하므로, 테스트 실행 동안만 127.0.0.1 로 답한다.
   (제품 코드가 아니라 테스트 실행 보조 파일이다.) */
const dns = require('node:dns');

const LOCAL = { address: '127.0.0.1', family: 4 };

function isLocal(host) {
  return host === 'localhost' || host === 'localhost.';
}

const origLookup = dns.lookup;
dns.lookup = function lookup(host, options, callback) {
  if (typeof options === 'function') {
    callback = options;
    options = {};
  }
  if (isLocal(host)) {
    if (options && options.all) return process.nextTick(callback, null, [LOCAL]);
    return process.nextTick(callback, null, LOCAL.address, LOCAL.family);
  }
  return origLookup.call(dns, host, options, callback);
};

const origPromiseLookup = dns.promises.lookup;
dns.promises.lookup = async function lookup(host, options) {
  if (isLocal(host)) {
    if (options && options.all) return [LOCAL];
    return { ...LOCAL };
  }
  return origPromiseLookup.call(dns.promises, host, options);
};
