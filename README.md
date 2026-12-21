<div align="center">

<img src="./assets/emotes/xiveventbuddy.png" alt="XIVEventBuddy"/>

# XIVEventBuddy

**A user friendly first discord bot to host your XIV events.**

<a title="Crowdin" target="_blank" href="https://crowdin.com/project/xiveventbuddy"><img src="https://badges.crowdin.net/xiveventbuddy/localized.svg"></a>

<a href="https://join.favware.tech" alt="Support Server"><img src="https://discord.com/api/guilds/512303595966824458/embed.png?style=banner2"/></a>

</div>

---

## About

XIVEventBuddy is a Discord bot that lets you host your FFXIV events on your Discord server. This bot aims to be user
friendly and it will never lock any features behind a paywall.

## Translating XIVEventBuddy <a href="https://crowdin.com/project/xiveventbuddy" target="_blank"><img src="https://support.crowdin.com/assets/logos/crowdin-core-logo.png" align="right" width="30%"></a>

We use **Crowdin** to translate XIVEventBuddy's messages into different languages. If you'd like to help by contributing
new translations (or improving existing ones), [**click here**](https://crowdin.com/project/xiveventbuddy). Thank you in
advance for any contributions!

### Changing language for a server

To change the language of a server you need to enable the "Community" feature on your Discord server. Once you have done
that, you can change the "Server Primary Language" under "Community Overview"

## Developing on XIVEventBuddy

### Requirements

- [`Node.js`]: To run the project.
- [`Postgres`]: A persistent storage database database.
- [`Redis`]: Scheduling tasks.

### [Set-Up - Refer to CONTRIBUTING.md]

## A note to aspiring developers who want to self host XIVEventBuddy

The developer team does not support the idea of other self-hosted instances of XIVEventBuddy. The team prides itself on
providing the best experience and support for the end-users. As such, an offshoot or unaffiliated mirror of
XIVEventBuddy may cause ill effects to the reputation and image of XIVEventBuddy. If you wish to see new features
implemented, please refer to the developing guidelines linked above.

In addition, XIVEventBuddy was built with a dependence on many services which need consistent maintenance and oversight
in order to function and behave properly. These include, but are not limited to,

- [`Postgres`]: A persistent storage database database
- [`Redis`]: Caching of queries and scheduling tasks.

With this in mind, it is also worth noting that XIVEventBuddy will in no way be capable of running on services such as
[Glitch] or [Heroku]. A dedicated VPS (Virtual Private Server) is required in order to maintain the proper production
environment.

## Regarding comparisons with another popular "raid" / "event" bot

When you look at XIVEventBuddy you may notice how the way it presents an event is very similar to how the popular "Raid
Helper" bot presents the event details to its users. This is very much intentional and it dates back to why
XIVEventBuddy was created in the first place. Back in 2024 I was in a Free Company whose name shall not be mentioned for
that FC and myself along my friends parted in a not amicable manner. Regardless, in this FC we initially used Raid
Helper, but many people from that FC including those who ran our weekly events voiced major annoyances with Raid Helper.
Being that I had written many Discord bots before and I have been leveraging the Discord API for as far back as ~2017 I
knew I could address these issues by creating a bot of my own specific for the FC quite easily. To this end I asked
everyone about what issues they had and catalogued those, while also adding my own frustrations with the bot. From here
I created the first version of XIVEventBuddy then named differently. When, as mentioned above, I parted from this FC in
June 2025 I had to _at least_ rebrand the bot as it had branding of that FC all over it. At this time I decided to
rename it to XIVEventBuddy and make the bot and GitHub repository public. Since then I have added many features to
XIVEventBuddy both to add features that I wanted for a bot as well as a couple that gave it more feature parity with
Raid Helper to make the transition from that bot to my own easier for people who understood my frustrations and desired
something better.

That said, if you don't want to read the full explanation then suffice to say that I have major gripes with Raid Helper
and over a longer period of time I decided to create XIVEventBuddy to replace it.

1. Raid Helper in general is more coded towards World of Warcraft than Final Fantasy 14. This is evident from when you
   set up an event and the struggles you have to go through during initial set up to get the comp of the raid party to
   actually properly match Final Fantasy 14. While this is something that is fixed after the initial setup, the fact
   remains that Raid Helper is not FF14 specific, which is all I personally care about.
2. Creating an event is cumbersome and convoluted. You have to go through many steps to create an entry with the default
   process even forcing you to jump from your server where you're creating the event to DMs with the bot.
   XIVEventBuddy's event creation process is all contained within the `/event create` command, keeping your focus on
   that one command and having everything available through that command.
3. The "Web View", "Comp" and "Gcal" links at the bottom of a Raid Helper entry are pretty useless
    1. "Web View" has no existence right whatsoever, you are planning an event for 8 people (24 for (Chaotic) Alliance
       Raids or Field Ops go up to 48, but neither Raid Helper nor XIVEventBuddy are really designed for 24/48 entries)
       and Discord is a perfectly fine platform to display all the information in, if laid out properly (more on this
       later)
    2. "Comp" is really only useful for massive groups. Furthermore, it shows 5 groups of 5 people each, which is not a
       format that is supported by FF14, again showing how Raid Helper is more focussed towards WoW.
    3. "Gcal" is nice to have but as a link at the bottom it is both tucked away and furthermore it restricts users to
       _just_ Google Calendar as opposed to offering options for other digital calendars such as Outlook, Office 365,
       Yahoo, or just a downloadable iCAL file for anything else. Supporting these other formats is very easy,
       especially in the current day and age of where AI could add this as a feature with a single prompt.
4. **Premium feature gating**: This is a MAJOR gripe of mine. Inherently I am not against gating your bot features
   behind a pay wall as I am well aware that a server to host a bot on, a domain to get the documentation on, and the
   time to work on the bot all costs money or opportunity cost. Three things regarding this
    1. First of all, if you want to get paid for your development time, server hosting, etc., then you should do so by
       opening yourself for donations through Patreon, Ko-fi, Paypal, etc. Make your product enticing and user-friendly
       enough that people _want_ to support you, rather than forcing people so they _must_ support you. People who
       support you willingly are much more likely to recommend you product to others than those who are begrudgingly
       forced to support you.
    2. Secondly, if you must pay wall features, then you as a bot developer should only pay wall features that cost you
       extra _beyond_ the basic functionality of your bot. For example, does your bot integrate with the Google API to
       do something with reverse geocoding for weather, maps, translation, or YouTube APIs, this is a perfectly valid
       feature to gate behind a pay wall because these APIs do cost significant amount of money beyond the costs you are
       paying anyway for the server. What I do NOT agree with, is gating features that do NOT require additional money
       or even development time to integrate for free. There are 2 features that I know of that are behind a premium pay
       wall in Raid Helper that I strongly disagree with. First of all, integration with Discord server events. Discord
       server events would literally be 1 API call to the Discord API with the data the bot already has anyway to send
       the Container component to the chat, just formatted slightly differently and with some additional checks in
       place. Secondly, automatically repeating events, with which I mean if "Event A" ends, another event is
       automatically created for the following week on the same day and same time. This is in a very valuable feature
       for raiding statics that will often raid on the same day and time every week and having automatically repeating
       events means that the raid leader only needs to set up the entry once and then never touch it again.
    3. And lastly, Raid Helper uses their own way of charging you for their premium feature rather than Discord's native
       App Monetization, which means that their premium features in general are poorly implemented. This forces them to
       use things such as their `/verify` command, which just means that it's more work for the user and therefore less
       user friendly and simple.
5. Raid Helper has an unnecessary bloated layout, especially on mobile. While the layout of the Container they use is
   somewhat fine (but far from sleek) on desktop, it is completely silly on mobile where it extends vertically to the
   point that very quickly it does not fit within 1 scroll length of a mobile phone. In the current day and age however
   it is extremely important to properly support mobile phones as so much of our social interactions happen on mobile
   phones and they're always with us. In XIVEventBuddy I fixed this by putting several elements on horizontally on the
   same row, with those elements wrapping flexibly to new lines within Discord's own limitations of less wide displays.
   You can see this especially if you open Discord in your webbrowser and compare event Containers of the 2 bots while
   using your browser's dev tools Device Toolbar to widen and shrink the window.
6. Raid Helper doesn't use unparsed mentions for the names of the people who signed up, instead, it uses the "display
   name" of each user from the server. This is all fine and well if your server has a strictly policy of having your
   Discord nickname set to your character's in-game name, however it completely falls apart if you do not. For example
   in many FF14 servers I set my nickname to `Favna Nitey [Alpha]` to indicate both my character name and my home world,
   on Raid Helper my entry is always `FavnaNitey[Al` because they decided to restrict the maximum length of name and to
   slightly mitigate names being completely illegible also remove all spaces. Likewise, if a user has not set any
   nickname whatsoever then they will be signing up with their chosen username which can be all kinds of things and
   linking back a random username to a specific person is beyond frustrating when you are the event manager. All the
   while this is very easily solved by simply changing the entries to mentions of those users which will still reflect
   their display name, but will also be clickable to show their profiles and find out exactly who it is. The _single_
   only downside to mentions is if someone signs up who barely ever talks in other channels and they will show up as
   "@unknown user" because Discord hasn't cached their profile on your client, however, I cannot do much about this
   Discord limitations and maybe you should get that person to send a message every now and then 🤷.
7. An extreme bloat of commands. At time of writing Raid Helper has 118 available chat input commands and at least 5
   message context menu commands. Many of these commands are only available to the raid leader / admin of a server,
   however, they are visible to every user simply because Raid Helper hasn't integrated their bot with Discord
   Permissions V2 framework which was released on April 27th 2022, 4.5 years ago at time of writing. Finding the right
   command for the right job is extremely hard with this many commands and you need a manual next to you to do anything
   because of it. XIVEventBuddy on the other hand comes with a mere 11 commands, 5 of which are Create, Delete, Edit,
   List events and remove event participants, _only_ 2 are settings related, 2 are to print current Eorzea and Server
   times, and then there's only help and info left. Sidenote, to count Raid Helper's commands I literally had to grab
   pen and paper and put a mark down for every command counted because I kept losing count scrolling through the list...
8. Double double (not a typo) notification system. Raid Helper has both event notifications and signup comments and
   treats these as separate systems. They are however effectively exactly the same with the only difference being when
   you as a raider enter the comment. XIVEventBuddy solves this by simply calling them "Comments". The second "double"
   comes from that Raid Helper has both a "notification channel" option as well as creating a private thread under an
   event entry and will send the notification/comment to both places at once, which is completely unnecessary.

Given all of these reasons I personally find Raid Helper to be overly complicated and cumbersome to use compared to
XIVEventBuddy, which offers a much more streamlined and user-friendly experience for managing events and event/raid
signups. Whenever I get familiar with people in a server that still use Raid Helper, and they get to know who I am, I
will often recommend switching to XIVEventBuddy while showing them how much easier it is to create/manage events while
also giving them an abridged version of the frustrations that I have written down here. To this day there has not been a
single server that hasn't corroborated my experiences with Raid Helper and hasn't also changed bots afterwards.

## Links

**XIVEventBuddy links**

- [Support Server][]
- [Patreon]

**Framework links**

- [Sapphire's Website][]

## Buy us some doughnuts

Favware projects is and always will be open source, even if we don't get donations. That being said, we know there are
amazing people who may still want to donate just to show their appreciation. Thank you very much in advance!

We accept donations through Ko-fi, Paypal, Patreon, GitHub Sponsorships, and various crypto currencies. You can use the
buttons below to donate through your method of choice.

|   Donate With   |                      Address                      |
| :-------------: | :-----------------------------------------------: |
|      Ko-fi      |  [Click Here](https://donate.favware.tech/kofi)   |
|     Patreon     | [Click Here](https://donate.favware.tech/patreon) |
|     PayPal      | [Click Here](https://donate.favware.tech/paypal)  |
| GitHub Sponsors |  [Click Here](https://github.com/sponsors/Favna)  |
|     Bitcoin     |       `1E643TNif2MTh75rugepmXuq35Tck4TnE5`        |
|    Ethereum     |   `0xF653F666903cd8739030D2721bF01095896F5D6E`    |
|    LiteCoin     |       `LZHvBkaJqKJRa8N7Dyu41Jd1PDBAofCik6`        |

[`postgres`]: https://postgresql.org
[`node.js`]: https://nodejs.org/en/download/current/
[`redis`]: https://redis.io
[glitch]: https://glitch.com/
[heroku]: https://www.heroku.com/
[patreon]: https://donate.favware.tech/patreon
[sapphire's website]: https://sapphirejs.dev
[set-up - refer to contributing.md]: /.github/CONTRIBUTING.md
[support server]: https://join.favware.tech
