---
date: 2022-04-29T21:37:00
lang: en
cover: 1.webp
tags:
  - articles
  - flags
  - language
  - design
---
# Why flags are problematic for a language selector

A while ago, I decided not to use flags for language selectors. Flags can work for Estonian, Lithuanian, Polish, and other national languages. Serious troubles start when the designer tries to use a flag for a multinational language.

![Language menu with flags in macOS](1.webp)

People speak English in Great Britain, the USA, Ireland, Canada, Australia, Malta, and other countries. French is an official language in France, Canada, Belgium, Switzerland, Cameroon, and other African countries. Russian is common in Ukraine, Russia, Belarus, Estonia, Latvia, Lithuania, Kazakhstan, Kyrgyzstan, Uzbekistan, and other countries.

![](2.webp)
*Source: [Wikipedia](https://en.wikipedia.org/wiki/List_of_countries_by_English-speaking_population#/media/File:Percent_of_English_speaking_population.png)*

Language is not the property of the government. Language is the property of all native speakers equally.

Also, using a flag for a language selector can be problematic for national languages too. Belarusians have two flags. The white-red-white flag is the real flag of the Belarusian people. The green-red flag is a flag of the dictatorship regime. Most language selectors with flags use the green-red flag. For the people of Belarus, it is very uncomfortable to see the green-red flag.

![The red and green flag of Lukashenko’s regime and the white-red-white flag of the Belarusian people](3.webp)

For many Ukrainians, the Russian language is native. It is horrible for them to see the Russian flag in the language selector because the Russian army, which invaded Ukraine, uses this flag.

![A tank with a Russian flag](4.webp)

## What should we use if we cannot use flags?

Use ISO 639 language abbreviations like ENG, UKR, RUS, BEL, EST, etc. Also, Windows 10 language abbreviations are cool, like ENG, УКР, РУС, БЕЛ, EST, etc. These abbreviations use the language’s alphabet.

![The same languages as flags, as ISO 639 codes and as Windows 10 labels](5.webp)

Abbreviations take up as much space as flags but are less problematic.

Abbreviations look very similar, which is a problem. What if the user needs to recognize which language is selected very quickly? This is important for the input method selector in macOS or other OS.

In this case, we can add colors for quick recognition. The first input method could be white, the second green, and the third red.

![](6.webp)
*Old macOS language settings and [Mike’s suggestion](https://twitter.com/mikeozornin/status/1503138437200859148)*

This way is much better than using flags because white and blue are much more distinct than some flags. For example, Slovenian 🇸🇮 and Slovakian 🇸🇰 flags look similar in small icons.

## P.S.

In one of the latest updates, Apple decided not to use flags for text input methods.

![Language menu with letters instead of flags in macOS](7.webp)
