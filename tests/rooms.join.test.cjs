// Run against a local test server with a disposable database. Test accounts persist.
// DND_TEST_DB=disposable PORT=3000 node --test tests/rooms.join.test.cjs
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

const port = Number(process.env.PORT ?? 3000);
const base = `http://127.0.0.1:${port}/api`;

async function request(path, status, token, body, method = "POST") {
    const response = await fetch(base + path, {
        method,
        headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
            ...(body && { "Content-Type": "application/json" })
        },
        body: JSON.stringify(body)
    });
    assert.equal(response.status, status, `${method} ${path} returned ${response.status}, expected ${status}`);
    return response.json();
}

async function register() {
    const username = "join-" + randomUUID();
    return request("/auth/register", 201, null, {
        username, email: username + "@example.com", password: randomUUID()
    });
}

test("joining the same room preserves membership, another room conflicts", {
    skip: process.env.DND_TEST_DB !== "disposable" && "Requires a disposable test database",
    timeout: 30000
}, async t => {
    const host = await register();
    const guest = await register();
    const other = await register();
    const outsider = await register();

    async function create(owner) {
        const { roomId } = await request("/rooms", 201, owner.accessToken, {
            name: "Join test " + randomUUID(), maxMembers: 2
        });
        const path = "/rooms/" + roomId;
        t.after(() => request(path, 200, owner.accessToken, undefined, "DELETE"));
        return path;
    }

    const room = await create(host);
    const second = await create(other);
    const join = (user, path = room, status = 200) =>
        request(path + "/join", status, user.accessToken);
    const members = async () => {
        const result = await request(room + "/roomMembers", 200, host.accessToken, undefined, "GET");
        return result.roomMembers.map(m => [m.id, m.role]).sort(([a], [b]) => a - b);
    };

    await join(host);
    assert.deepEqual(await members(), [[host.user.id, "HOST"]]);

    // Two simultaneous taps on the last free slot must both succeed.
    await Promise.all([join(guest), join(guest)]);
    await join(guest);
    await join(host);
    const expected = [[host.user.id, "HOST"], [guest.user.id, "PLAYER"]];
    assert.deepEqual(await members(), expected);
    assert.equal((await join(outsider, room, 409)).message, "Room is full");

    for (const user of [host, guest]) {
        const conflict = await join(user, second, 409);
        assert.equal(conflict.code, "USER_ALREADY_IN_ROOM");
        assert.equal(conflict.message, "User already in room");
    }
    assert.deepEqual(await members(), expected);
    await request(room + "/leave", 200, guest.accessToken);
    await join(guest, second);
    await request(room + "/close", 200, host.accessToken);
    assert.equal((await join(host, room, 409)).message, "Room closed");
    await request(room + "/reopen", 200, host.accessToken);
    await join(host);
    assert.deepEqual(await members(), [[host.user.id, "HOST"]]);
});
