# Don't think the same as me

A party game for one big screen and everyone's phones. The admin secretly picks an answer. Pick a different one to score.

## Post it on GitHub

1. On github.com, click **+**, then **New repository**. Name it (for example `party-game`), choose **Public**, and click **Create repository**.
2. Click **uploading an existing file**. Open this folder on your computer, select **everything inside it**, and drag it onto the page. `index.html` must be at the top level, not inside another folder.
3. Click **Commit changes**.
4. Open **Settings**, then **Pages**. Under **Branch**, choose **main** and **/ (root)**, then click **Save**.
5. Wait a minute or two and refresh. Your link looks like `https://YOUR-NAME.github.io/party-game/`.

The QR codes use that link automatically.

## Play

1. Open the link on the big screen (laptop, TV or iPad) and click **Host on this screen**.
2. Players scan the QR code, or open the link and type the room code.
3. Click **Connect admin phone** and let only the admin scan that code. It shows the secret pick.
4. The admin taps **Start game**.

No admin phone? Press a number key on the host keyboard to pick secretly, or let the computer pick in Settings.
Keep the main screen's page open: it runs the game. If it closes by accident, open the link again and click **Reopen room**.

## Add your own music

- **On one computer:** Settings, Music, Add a song. It stays in that browser.
- **For the website:** upload songs to the `music` folder, then list the file names in `music/playlist.json`, for example `["party.mp3", "drumroll.mp3"]`. They appear in the Music settings.

Anyone can download files in a public repository, so only upload music you are allowed to share.

## Move your categories to another computer

Settings, Categories, Edit as text. Copy the text and paste it into the same place on the other computer.
To change the list everyone starts with, edit `js/categories.js`.

## Good to know

- Phones and the main screen talk through free public message relays (listed in `js/config.js`). Messages are encrypted, but these relays are run by others and come with no guarantee. The game uses several at once in case one is down.
- Some school or office Wi-Fi blocks these relays. Mobile data or a hotspot gets around that.
- Fonts are Bricolage Grotesque and Figtree, both free under the SIL Open Font License.
