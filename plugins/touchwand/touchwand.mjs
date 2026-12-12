export class Touchwand {
  constructor(base, request = fetch) {
    this.base = base;
    this.request = request;
    this.cookie = '';
    this.loginName = null;
  }
  async call(path, {method = 'GET', body, allowEmpty = false} = {}) {
    let response;
    try {
      response = await this.request(this.base + path, {
        method, redirect: 'manual', signal: AbortSignal.timeout(8000),
        headers: {Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest',
          ...(this.cookie ? {Cookie: this.cookie} : {}),
          ...(body ? {'Content-Type': 'application/json'} : {})},
        ...(body ? {body: JSON.stringify(body)} : {})
      });
    } catch {
      throw new Error('Controller unreachable. Check the home connection.');
    }
    if ([301, 302, 303, 307, 308, 401, 403].includes(response.status)) {
      throw new Error('Touchwand login required or expired.');
    }
    if (!response.ok) throw new Error(`Controller returned HTTP ${response.status}.`);
    const cookies = response.headers.getSetCookie();
    if (cookies.length) this.cookie = cookies.map(c => c.split(';')[0]).join('; ');
    const raw = await response.text();
    if (allowEmpty && !raw.trim()) return null;
    if (raw.trim() === 'pairing') throw new Error('Controller is in pairing mode. Try again later.');
    try { return JSON.parse(raw); }
    catch { throw new Error('Controller did not return JSON. Login may have expired.'); }
  }
  async login(username, password) {
    // The vendor requires query-string credentials. Never log this URL or response:
    // the login response may also contain the password.
    const query = new URLSearchParams({user: username.trim(), psw: password});
    const user = await this.call('/auth/login?' + query);
    if (!this.cookie) throw new Error('Touchwand did not establish a login session.');
    this.loginName = user?.login ?? username.trim();
  }
  async inventory() {
    const units = await this.units();
    const rooms = list(await this.call('/rooms/listRooms'));
    return {
      units,
      rooms: rooms.map(r => ({id: r.id, name: r.name ?? `Room ${r.id}`}))
    };
  }
  async units() {
    return list(await this.call('/units/listUnits')).map(normalizeUnit);
  }
  async action(unit, action) {
    const value = actionValue(unit, action);
    await this.call('/units/action', {method: 'POST', body: {id: unit.id, value}, allowEmpty: true});
    return value;
  }
}
export function normalizeUnit(u) {
  return {id: u.id, name: u.name ?? `Device ${u.id}`, type: u.type ?? 'unknown',
    roomId: u.roomId ?? u.room?.id ?? u.room ?? null,
    state: u.currStatus ?? null, status: u.status ?? 'unknown'};
}
export const controllable = unit => ['switch', 'dimmer'].includes(String(unit.type).toLowerCase());
export function level(unit) {
  const value = typeof unit.state === 'object' && unit.state !== null
    ? (unit.state.height ?? unit.state.value) : unit.state;
  if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) return null;
  return Number(value);
}
export function actionValue(unit, action) {
  if (!controllable(unit)) throw new Error('This device does not support light controls.');
  if (unit.id === null || unit.id === '' || !Number.isSafeInteger(Number(unit.id))) throw new Error('Invalid controller device ID.');
  if (typeof action.on === 'boolean' && action.brightness === undefined) return action.on ? 99 : 0;
  if (String(unit.type).toLowerCase() === 'dimmer' && action.on === undefined
    && Number.isInteger(action.brightness) && action.brightness >= 0 && action.brightness <= 100) {
    return Math.min(99, action.brightness);
  }
  throw new Error('Invalid light command.');
}
export function list(value) {
  if (Array.isArray(value)) return value.filter(v => v && typeof v === 'object');
  if (value && typeof value === 'object') {
    const items = Object.values(value).find(Array.isArray);
    if (items) return list(items);
  }
  throw new Error('Unexpected controller inventory format.');
}
