// Verbinding tussen het grote scherm en de telefoons.
// Berichten zijn versleuteld met de sleutel uit de QR-code en lopen via drie openbare doorgeefservers.
{
const HOSTS = self.VQ_BROKERS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
self.rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
self.Net = function (room, key, sub, onmsg, onstat) {
  const raw = Uint8Array.from(key.match(/../g), h => parseInt(h, 16));
  const k = crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  const base = 'vierquiz/' + room + '/';
  const live = () => cs.filter(c => c.connected).length;
  const cs = HOSTS.map(h => {
    const c = mqtt.connect(h, { protocolVersion: 4, reconnectPeriod: 2000, connectTimeout: 8000, keepalive: 25, clientId: 'vq' + rnd(8) });
    c.on('connect', () => { c.subscribe(base + sub, { qos: 1 }); onstat?.(live()); });
    c.on('close', () => onstat?.(live()));
    c.on('error', () => {});
    c.on('message', async (t, b) => {
      try {
        const u = new Uint8Array(b);
        const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, await k, u.slice(12));
        onmsg(JSON.parse(new TextDecoder().decode(p)));
      } catch {}
    });
    return c;
  });
  this.live = live;
  this.wake = () => cs.forEach(c => { if (!c.connected) c.reconnect(); });
  this.send = async (topic, obj, retain) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const e = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await k, new TextEncoder().encode(JSON.stringify(obj))));
    const out = new Uint8Array(12 + e.length); out.set(iv); out.set(e, 12);
    cs.forEach(c => c.connected && c.publish(base + topic, out, { qos: 1, retain: !!retain }));
  };
};
}
