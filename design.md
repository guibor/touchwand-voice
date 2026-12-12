# Touchwand Voice
Each installation serves one household. Only the local Node runtime needs access
to the controller. The desktop plugin uses standard input and output. Apple Home
uses a separate optional HAP bridge.

## Setup and controls
- setup.mjs reads the LAN login with a masked password, discovers the inventory
  and saves the confirmed allowlist and aliases under the user's home directory.
  check.mjs runs the dry-run path. install.mjs registers this checkout in Codex.
- plugins/touchwand/touchwand.mjs implements login, room and unit listing, state
  normalization and the switch or dimmer command. It does not follow redirects.
- lights.mjs provides connect, approved and run. It binds each approval to the
  controller ID, name, type and room ID. select.mjs resolves exact names, rooms,
  IDs or all approved lights. run validates the batch, skips unchanged values
  and checks state after each command. Uncertain writes stop the batch.
- server.mjs exposes the tools in tools.mjs over newline-delimited JSON-RPC.
  The marketplace points at the self-contained plugin folder. The skill covers
  spoken ambiguity and exclusions. Tool responses omit login and pairing data.
- siri.mjs uses pairing to persist a random bridge identity and private PIN.
  makeBridge maps approved lights to HomeKit Lightbulb services and serializes
  operations. Refreshes reflect changes from wall switches. Only main publishes
  the bridge. Apple Home handles rooms, voice recognition and permissions.
- test/voice.test.mjs uses fixtures/controller.mjs on loopback, an MCP client
  and HomeKit characteristic handlers. Set TEST_PLUGIN_ROOT to test an installed
  plugin copy. No real home configuration is needed.
