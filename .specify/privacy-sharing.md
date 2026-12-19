# Profiles, privacy and sharing

## Profiles on one device

- One device belongs to one adult. Profile kinds: `owner` (the adult whose device it
  is), `child` (simple mode, the adult features, sharing,
  the relay and private records closed whatever its switches say) and `guest`
  (ephemeral). There are no other adult profiles.
- Simple / complex mode (owner, 2026-12-19; was kid / adult): only a preset, not a lock.
  Simple switches on `faces` (Misty and the days with faces), `simpleVocab` (the small
  growing vocabulary) and `gentle` (gentler names and wording) and switches off the adult
  features (diary, sex, boundaries, parking, compass, desired, partner, cycle); complex
  switches the three off and returns the adult features to a new profile's defaults.
  Every switch stays changeable in Fine-tuning afterwards, also for a simple-mode adult;
  the identity card shows the preset the switches match, a mixed state the last one pressed.
- Only the owner can have a PIN. It seals the owner's private partner and intimate
  records, cycle log and diary pages, locks the owner profile after inactivity, and is the one key
  that ends guest mode or opens the owner profile from a child's. A child profile
  never shows PIN settings.
- A child profile does not record who writes in it: the device is the owner's, so the
  child writing and a parent writing for the child are the same case. Adding a child
  asks only for a name no other profile has.
- Switching into a child profile, and between children, needs no PIN. Entering the
  owner profile with a PIN always asks for it.
- A child profile can be logged into quickly from the owner profile ("log for
  Ema") without leaving the owner's session.
- Guest mode: started by the owner from the profile chooser; the guest sees a fresh
  demo profile with fictional sample data, can try everything, and cannot reach export
  or settings beyond language. Only the owner PIN ends it, and ending it wipes the guest
  data.
- An owner without a PIN who starts guest mode first sets the PIN; cancelling starts
  nothing.
- Adding a child and guest mode live on the profile chooser, shown to the owner. The
  profiles are tall cards (a child's drop wears a smile), always followed by a grey guest
  card with a question mark from which the owner starts guest mode.
- With more than one profile, home names the profile in use and opens the switcher, so
  nobody logs into someone else's journal unknowingly.
- Children travel in the owner's backup with their records; the guest never does.
- A forgotten PIN cannot be recovered (no account, no server); the app says so when a
  PIN is chosen and in help ("Profiles, PIN and guest").

## Share levels

Per entry, with a per-profile default: `private` (default), `district` (only the city
district and its changes), `feeling` (feelings + intensity, no note), `full` (also the
note, and an optional "let's talk about this" flag). Partner, intimate and cycle records are
always private unless one record's needs (partner) or ratings (intimate) are sent, explicitly
and sealed, to one partner through the relay (no text travels, the sender keeps no copy of the
content among the people, the receiver sees it as "a private record just for you"), and never appear in stats,
the city, child views or exports without a separate confirmation.

The personal diary has no share level: its pages are sealed like intimate records (see "Records at rest"),
never shared, never in a snapshot, the city, stats, a kid or guest view, and never in
any model input; dictation into it runs only on the device. The encrypted backup carries the pages
sealed as they are stored, so they open on a new device with the same PIN; the plain
export leaves them out.

## Records at rest

Every record the person wrote (entries, key events, people, groups, talks, received snapshots)
is stored unreadable on the device, also without a PIN, and the app opens it on use. Why: the
raw storage (devtools, a disk copy, other tools) shows no text. The honest limit: without a
PIN the key lives on the device, so this stops reading the storage, not someone who opens the
app; a locked profile still shows its city and journal. Private records (partner, intimate,
day rating, diary, parked thoughts) use a second key that a PIN, when set, wraps, so they
need the PIN; setting, changing or removing a PIN never re-encrypts records. Settings,
profiles, pairings and storage connections stay readable (the compass and the "needs now"
status too, for now). Open time of 2000 records measured +62 ms on a 4x slowed CPU.

An entry's `place` (where the person was) never leaves the device at any level: not in
snapshots, not to the AI, not in the aggregate; only the person's own backup carries it.

The quick log offers the share chips in its last step once someone is paired (the
brief's "check-in + optional share switch"); a person who never paired sees none of it.

"What helps me now" is about now: needs shift with the situation (research finds no
single primary love language), so the status carries its time, the partner reads how
old it is, and one older than a day is not sent. Besides presence, touch, words, help,
time together, space and being heard there is reassurance ("we are fine"), because a
wish for space is often read as rejection; the partner's view of space says so.

## Partner and family exchange without a server

- Pairing: two devices exchange public keys (ECDH P-256 via WebCrypto) by scanning
  each other's QR code. Each later snapshot is encrypted (AES-GCM) for the paired
  person.
- A snapshot holds only what the share levels allow: current district, recent shared
  feelings, "what helps me now", talk requests. It travels as a QR code (compressed,
  split into several codes when needed) or as a file through the Web Share API.
- The receiving device shows the person's state and "what can we do from our
  position" advice.
- The owner can mark one paired person as their partner. Only that person's snapshot
  also carries the owner's partner question limits (spice and trust), only when the
  owner set them and has the partner part on; a received value counts only from the
  person marked as partner on the receiving side, and anything that is not a valid
  pair of levels is dropped. Why: the limits say how far intimate questions may go,
  which is for the partner, not for the family.

## Backup and device transfer

Full export and import as a password-encrypted file (PBKDF2 + AES-GCM); a plain JSON
export for the person's own use. Importing merges by entry id.

Pairings travel in the encrypted backup only: each profile's pairing key pair and its
paired people (names, colours, relay addresses), so a lost phone does not mean pairing
again in person with everyone. Why: the backup is sealed with the person's password,
which makes it as safe a home for the key as the phone; the plain export never carries
keys or paired people. A restore takes the backup's key only for a profile that has no
pairing on this device yet; a profile already paired here keeps its own key, and the
backup's people show as "pair again" until they scan this profile's code once more (or
something they send opens). Why: replacing a working key would silently cut off the
people paired with it on this device.

The journal is the only copy, so the app asks the browser for persistent storage after
the first saved entry, and "Your data" shows whether it is protected and when the last
export was made; never a warning or a reminder to back up (that would be a guilt text).
Why: browsers may evict a site's storage (Safari after 7 days without a visit for a site
that is not installed), and people lose years of entries with a phone.

The owner can delete everything on this device in one place (all profiles, journals,
the diary, pairings, settings, the AI model), behind the owner PIN and a confirmation
that names what goes. Why: deleting one's data must not need an email to anyone; a child
or guest session never sees it.

## Account and security (owner, 2026-12-19)

"About me" of the owner profile (never a child or the guest) has one card for the account
and the PIN, so the person sees in one place who can reach their data. A switch offers the
welcome's two modes, local mode and registered account. The registered account opens a
panel: what an account adds, its price as the relay states it publicly (asked only once the
panel opens, so local mode makes no external call; monthly 1.50 EUR when it cannot be asked; the yearly 12 EUR is not offered yet), a sign-in with name and password,
and "Register a new account", which goes to the account portal; the portal sends the new
account back and the app signs in with it. Signed in, the card names the account on this
device, with "Sign out of this device" (back to local mode: the backup stops, the relay turns
off, the account stays) and "Manage account" (the portal). Under it, the local protection
with a PIN says plainly whether a PIN is set, or that without it nothing on this device is
protected, with set, change, remove and the lock delay.

## Relay server (opt-in)

The default relay is `https://api.feeltuner.com` (the address used when the relay is turned
on; it stays opt-in). Backup accounts may wait for the owner's approval, and people register
and pay on `https://account.feeltuner.com`; payment covers server storage, sync and
notifications only. The first-run restore and Settings use it; another address ("own
server") is not allowed yet (owner, 2026-12-19): its switch and field stay in the code,
hidden behind one flag. Login names are 1 to 32 characters
of lowercase letters, digits, dot, dash or underscore. An address typed without a
scheme gets `https://`; plain `http://` is refused (only localhost is allowed, for development).

A minimal relay in the private server repository: paired devices post and fetch
end-to-end encrypted blobs (snapshots, talk requests, help calls) addressed by
device key, and receive Web Push notifications ("Lucia wants to talk", "new state
from Peter") whose payload carries no readable content. Off by default; enabled in
settings with a server URL, after which it is the only runtime call besides the AI
model download. Blobs expire after delivery or 30
days. The relay never sees plain content, names or keys.

With the relay on, sharing goes out by itself: a saved entry with a shared level or a
changed needs status sends a sealed snapshot to every paired person on the relay,
silently; only a "let's talk" entry, a talk request and a help call wake the partner.
The open app checks the relay on start, when it comes to the front and every minute,
and an unanswered help call or talk request shows on home, so it is seen without a
push. A help call is answered ("on my way", "I'll call", "can't now, I'll get back"),
and the caller sees the answer.

A partner or intimate record can be shared on purpose with one paired partner from the
private list at the top of the journal: its needs or ratings travel sealed for that person only (relay or file/QR), never inside a
snapshot.

## Own storage (opt-in)

The owner can connect one cloud storage account (Google Drive, Dropbox or OneDrive) in
Settings, "My storage". It serves backup and restore of the owner's own data only; an
exchange between people never goes through it (that stays on the relay or QR/file). Off
by default; a child or guest profile never sees it, and the connection belongs to the
device owner, not to a profile.
Why: a phone is lost or replaced and the journal is the only copy; people already have a
storage account they trust, so no FeelTuner account or payment is needed.

The backup is encrypted on this device with the person's password before it leaves; the
provider sees only that a file exists in FeelTuner's private app folder, its size and when
it changes, never content, and FeelTuner sees nothing else in the account. Before
connecting, the page says this plainly, including that Google asks to confirm the
connection again after about an hour, and that a connection needing a tap shows one quiet
line, never a modal. Disconnecting forgets the access on this device; the file stays in
the account.

## Backend seam

`src/sync/` defines a `SyncAdapter` interface (push snapshot, pull snapshots, pair,
notify, call for help). Phase one ships `LocalAdapter` (QR / file) only. The private
server implements the HTTP contract in `docs/server-api.md`; the server sees only
end-to-end encrypted blobs. Payment covers only server storage, sync and notifications.
