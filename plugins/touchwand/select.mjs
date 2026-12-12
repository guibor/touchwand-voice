class AgentError extends Error {
  constructor(message, status = 400, candidates) {super(message);this.status = status;this.candidates = candidates;}
}
const normalized = value => String(value).normalize('NFKC').trim().toLocaleLowerCase();
function fields(input, allowed) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(k => !allowed.includes(k)))
    throw new AgentError('Invalid request fields.');
}
export function selectLights(inventory, selector) {
  fields(selector, ['ids', 'names', 'room', 'all']);
  const modes = ['ids', 'names', 'all'].filter(k => selector[k] !== undefined);
  if (modes.length > 1 || (!modes.length && selector.room === undefined)) throw new AgentError('Choose IDs, names, a room, or all lights.');
  if (selector.all !== undefined && selector.all !== true) throw new AgentError('all must be true.');
  let lights = inventory.lights;
  if (selector.room !== undefined) {
    if (typeof selector.room !== 'string' || !selector.room.trim()) throw new AgentError('Room must be a nonempty name or ID.');
    const matched = lights.filter(u => normalized(u.room) === normalized(selector.room) || String(u.roomId) === selector.room);
    if (!matched.length) throw new AgentError('No lighting circuits match that room.', 404);
    if (new Set(matched.map(u => String(u.roomId))).size > 1) throw new AgentError('Room name is ambiguous. Use a room ID.', 409, matched);
    lights = matched;
  }
  for (const key of ['ids', 'names']) {
    if (selector[key] === undefined) continue;
    if (!Array.isArray(selector[key]) || !selector[key].length || selector[key].length > 100
      || selector[key].some(v => !['string', 'number'].includes(typeof v) || !String(v).trim())) throw new AgentError('Provide a nonempty list of light IDs or names.');
    lights = selector[key].map(value => {
      const matches = lights.filter(u => key === 'ids' ? String(u.id) === String(value)
        : normalized(u.name) === normalized(value) || normalized(u.controllerName) === normalized(value));
      if (!matches.length) throw new AgentError(`No designated light matches ${String(value)}. List lights first.`, 404);
      if (matches.length > 1) throw new AgentError(`Ambiguous light name: ${String(value)}. Specify a room or ID.`, 409, matches);
      return matches[0];
    });
  }
  if (!lights.length) throw new AgentError('No designated lights selected.', 404);
  if (new Set(lights.map(u => String(u.id))).size !== lights.length) throw new AgentError('A light was selected more than once.');
  return lights;
}
