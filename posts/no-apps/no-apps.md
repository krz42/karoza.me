---
date: 2024-06-30T20:33:00
lang: en
lead: Do people really need the Uber app to take a taxi? Computer technologies have evolved to the point where we have apps for everything, from paying for a bus to ordering food. But let’s pause for a moment and ask ourselves, do we really need them?
tags:
  - articles
  - design
---
# Failure of the App-Based Approach

Do people really need the Uber app to take a taxi?

> “People don’t want to buy a quarter-inch drill. They want a quarter-inch hole!”
> © Theodore Levitt, professor at the Harvard Business School

In [The Design of Everyday Things](https://www.goodreads.com/book/show/840.The_Design_of_Everyday_Things), Donald Norman goes even further and proposes thinking about why people need a hole. They probably want to put a drawer on the wall. So, what about apps?

Computer technologies have evolved to the point where we have apps for everything, from paying for a bus to ordering food. But let’s pause for a moment and ask ourselves, do we really need them?

Do we truly need dozens of apps with similar UIs to order a taxi? In reality, people need to get from point A to point B; using an app is just a way to do it. And when it is just a way, this way can be different. What if apps were a mistake? What if they are just another example of status quo bias?

In the 1980s, [Douglas Engelbart](https://en.wikipedia.org/wiki/Douglas_Engelbart) angled the mouse pointer at about 45 degrees to make it more distinguishable against pixelated backgrounds than the original vertical arrow. It’s 2024, and we have high-resolution screens, so there is no longer a reason for the cursor to look like this.

Apple designers proved this when they redesigned the cursor for iPadOS, but Windows, Linux distributions, and macOS still have tilted cursors from the 1980s.

Consider this: we still have staggered keyboards instead of ortholinear keyboards because, in the 19th century, shifting the keys was beneficial to prevent jamming and accommodate the mechanical linkages and type bars in typewriters.

Imagine designing a keyboard from scratch in 2024. You will probably put keys in a grid, as it is the most logical way. Non-typing keyboards, like music samplers or control panels, prove this. But we still have staggered keyboards because of traditions.

Could apps be a similar case of technological inertia? What if we use applications because we are accustomed to them, not because it’s the best way to do things?

While many are okay with the current app-centric landscape, a growing number of designers and founders are engaging with the ‘appless’ approach. This article will explore strategies for a future without apps.

## AI-based portable device

The first two companies to try to change this app-domination approach with AI-companion were [Humane with its Ai Pin](https://humane.com/aipin) and [rabbit with its r1](https://www.rabbit.tech/rabbit-r1).

Both companies see a problem in apps and try to provide a more intuitive solution based on the voice interface: you say something, and the device does it.

Due to the current state of their implementation, both companies have received a lot of criticism. People don’t understand why they need another portable device worse than their phone in every aspect and question why these functionalities can’t just be apps, even though the philosophy behind these devices is to move away from the app-based paradigm.

## AI-based personal assistant

It’s what people actually want and agree to use. Imagine an AI that can manage tasks like a human personal assistant. Instead of finding an app, downloading it, registering in it, and trying to understand how to use it, you just ask by voice or type what you want, and it does it in the best possible way. Obviously, with some UIs in between to make the process faster and easier. It looks like a fantastic user experience.

Most of the big players in the AI market want to achieve it. We can see the ‘Call Arc’ feature in the [Arc Search app](https://apps.apple.com/us/app/arc-search-find-it-faster/id6472513080), [voice mode for ChatGPT](https://openai.com/index/chatgpt-can-now-see-hear-and-speak/), announcements of huge Siri updates, and Gemini integration to Android. The problem is that it is a highly complex task. OpenAI and Google have given up and created their own app stores for specialized chats because creating a specialized chat-based assistant is much easier than making a universal one.

## Protocol-based solutions

Instead of creating their own user interface, those services connect to some existing protocol. For users, it means familiar interactions, and for the service, removing the necessity to create its own UI.

I can mention the [Matter standard](https://en.wikipedia.org/wiki/Matter_(standard)), which makes smart home devices work together without being locked into one vendor. With this standard, you only need one app that supports it, rather than requiring a separate app for each vendor. Another example is the [CalDAV protocol](https://en.wikipedia.org/wiki/CalDAV), which allows you to synchronize calendars with any preferred app.

So, using existing protocols and standards can minimize the number of apps and digital waste overall. Instead of creating separate apps, developers can consider integrating into some standard or creating an API-only service that can be used by existing applications and OS to improve user experience.

## OS-integrated solutions

Spotlight’s built-in features are one example; instead of using separate apps, you can do calculations or currency conversions right at the Spotlight search. This is a much more straightforward and easy way to do this. You are already thinking about the task, not the app that can do it. And with the latest AI update for Apple, it can be even better.

An app should disappear and become a feature to provide a better user experience. This happened with Shazam, which no longer requires a separate app and can be called from a shortcut menu or Siri.

Some apps are integrated into an OS that way, which doesn’t feel like apps anymore, so they almost disappear. Two examples here are my favorite [File Converter](https://github.com/Tichau/FileConverter) and [7-zip](https://www.7-zip.org/). Both use a right-click menu instead for the primary interaction, which is a much more context-based user flow and better than opening the app and then manipulating it.

Another example of an OS feature that makes apps look less like apps is a Share Menu on mobile devices. It makes communication more straightforward. [Google](https://apps.apple.com/us/app/google/id284815942) uses this menu to launch Lens recognition and [mymind](https://mymind.com/) for saving notes in your knowledge base.

So, the idea here is that instead of forcing users to launch the app first, apps provide solutions where they are needed.

Unfortunately, operating systems are very closed and do not allow third-party developers to integrate apps into an OS fully. Imagine how better Grammarly’s experience would be with OS integration. Instead of an annoying floating bubble on your screen, it would replace the OS-default spell-checker and work with a right-click menu.

App developers who care about user experience should consider integrating their apps with OS features like the right-click menu, Siri shortcuts, and Share menu integration. For now, developers do not use many of those features because they try to lock users into their apps.

## App-integrated solutions

Sometimes, instead of creating new apps, it is better to integrate the solution into existing apps that people use daily. For example, my banking app lets me buy transport tickets in most Polish cities through the [moBiLET](https://www.mobilet.pl/). I don’t need separate apps for each city or transport company.

The same goes for the payment system [BLIK](https://blik.com/en); it’s just a section in my bank application, not a separate app.

Google only does half the work; it suggests calling a taxi from the [Maps app](https://apps.apple.com/us/app/google-maps/id585027354), but it’s just a shortcut for opening or installing a taxi app. Ordering a taxi directly through the Maps app would be much better.

Integrating the solution into another application or service, whether as a replacement for or in addition to your own app, is an excellent way to expand the user base and make user interactions more familiar.

## In-line bots

It is also an example of an app-integrated solution for messengers. In Telegram, you can call bots using their slug, for example, @imdb to find a movie, @bing to find an image, or @gamee to start a game with your friend.

Other apps like Skype, ChatGPT, and Discord also have similar solutions, but Telegram is better because it doesn’t require adding a bot, and the interaction feels seamless.

## Stationary devices

Imagine — you need a separate app for every grocery store because it’s the only way to pay for groceries. Compared to the current state, where you just need to bring your phone closer to a payment terminal, it looks crazy.

But we accept entirely the same crazy state in other domains; for example, to rent a scooter or bike, I need to have different apps for each provider. Having a small terminal on each bike would be much better. This solution probably requires some work to protect from fraud, but in terms of UX, it feels much better.

Every modern city has many stationary devices: ATMs, ticket kiosks, vending machines, automated recycling machines, postage kiosks, etc. They all have their own interfaces and do not require installing an app.

In some cities like Tallinn or Wrocław, instead of paper or digital tickets for public transport, there are many small payment terminals on the bus or tram, where you can pay for your ride by card. It’s much easier than buying tickets in the app.

Sometimes, having a physical stationary device is better than an app.

## People-centric OS

In the book [User Friendly](https://www.goodreads.com/book/show/41940285-user-friendly), Cliff Kuang and Robert Fabricant present the idea of an OS based not on apps but on people and their social relationships. How would this OS change the way we think? Would it make us more socialized and collaborative? This OS is presented in the book just like the idea, but I can speculate a little about how it can be done.

To meet someone, you probably don’t need to call a taxi to their place; you will click on the person icon and tap on something inside, and it will propose options for how to go to this person or the place where you agreed to meet.

This OS would probably have a multiplayer mode for all its features. For example, you can listen to music, read a book, or watch a movie with any of your connections.

When you get bored, instead of using TikTok, you can write or choose what you want to do, and the OS will find someone from your connection who is also interested in it. It may even propose some new people who are your real soulmates.

It is exciting to imagine an OS that advances social relationships, respects personal borders, and is helpful to society. But it is unrealistic to expect something like this in the following decades.

## Reflection

Personally, I hate having so many apps on my phone. I once had three messengers on my phone, Viber, Telegram, and WhatsApp, to connect to people. Previously, we just had emails; anyone from any email client could write to us. Why do we think having three apps is better? Why should I have another app in Warsaw to take a ride on a public bike than in Płock? It makes even less sense because every other app tries to be a super-app like Chinese WeChat; for example, Microsoft added news to Skype. Who even wanted it?

Companies like to lock us on their apps, send dozens of marketing notifications without paying for SMS, and use our data for their needs. From a business perspective, I fully understand why they do this.

Theoretically, global solutions for non-app OS can be worse than the current state. It doesn’t look like a good idea when Apple, Google, or Microsoft make all decisions instead of you. Yes, it will be very user-friendly, but the price can be too high. We wouldn’t get a monopoly on digital services.

But I hope it will never happen because the EU controls global players, even regarding UX. So, it will probably also control non-app OS. With regulations, it can be even more competitive than the current state. Choosing which taxi provider to use for each ride instead of choosing once when downloading an app will ensure that those companies provide better prices and service each time, not only for the first five rides.

In addition to a better user experience, we can have a more competitive landscape, as users will no longer be locked into apps.

I have no hope of changing the current app’s dominance very fast. This article aims to make designers and founders think: Maybe we should not create an app to provide a better user experience.

Sometimes, an application is the best solution, but sometimes, having no app is better. My goal here is to show that this alternative also exists.

*First published on [Medium](https://karoza.medium.com/no-apps-8abfcf11db46), where it also has pictures.*
