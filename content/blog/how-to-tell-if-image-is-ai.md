---
title: "How to Tell If an Image Is AI-Generated: 6 Checks That Work in 2026"
description: "Is that photo real? 6 checks, from the label hidden in the file to Google's SynthID test, what each can prove, and a 2-minute routine for viral images."
date: 2026-12-19
tool: /tools/ai-image-checker/
emoji: 🕵️
tldr: "**Start with the file itself.** ChatGPT, Gemini, Firefly and others hide an AI label inside the images they make. Our [AI image checker](/tools/ai-image-checker/) reads it in your browser. | **No label proves nothing.** Screenshots and social apps remove labels, so then use the other checks. | Google can help twice: **About this image** in Search and Lens shows labels, and the **Gemini app** checks Google's invisible SynthID watermark. | Looking for weird hands is no longer enough. **Reverse image search** and checking who posted it beat staring at pixels."
---

AI images used to give themselves away with six-fingered hands and melted text. In 2026 the best ones don't. You can still find out where most images came from, though. Here are six checks, in the order that saves the most time, with an honest note on what each one can and can't prove.

## 1. Read the label inside the file

Most big AI image tools now write a note into every file they make. It's invisible in the picture, but it sits in the file's metadata:

- **Content Credentials (C2PA):** a signed record saying which tool made the image. ChatGPT, Google Gemini, Adobe Firefly, Microsoft Designer and the FLUX API add it.
- **The IPTC AI tag:** a "made by generative AI" value in the photo's metadata. Meta AI, Midjourney and Google Photos' Magic Editor use it.
- **Prompts and settings:** Stable Diffusion apps save the prompt that made the image.

Drop the file into our free **[AI image checker](/tools/ai-image-checker/)** and it shows every label it finds, in plain words, without uploading your image.

**What it proves:** a label from ChatGPT or Gemini is strong evidence. Real photos almost never carry one.
**What it can't prove:** that an image without a label is real. Labels disappear when an image is screenshotted, resized or posted to social media. [We tested it](/blog/why-ai-labels-disappear/): every re-saved copy lost its label. So when the file is a screenshot or came from WhatsApp, go on to the next checks.

## 2. Use "About this image" in Google

Google Search, Google Lens and Circle to Search have an **About this image** panel. Open an image result, tap the three dots, and choose About this image. It shows when Google first saw the image, where else it appears, and, when the file has Content Credentials, whether it was made or edited with AI.

**What it proves:** where the image has been and, often, its first appearance online. A photo of a "breaking" event that was online two years ago isn't from today.
**What it can't prove:** much about a brand-new image Google hasn't indexed yet.

## 3. Ask Gemini to check for SynthID

Google hides an invisible watermark called **SynthID** in the pixels of images made with its AI. Unlike metadata, it's designed to survive screenshots and compression. Upload the image to [Gemini](https://gemini.google.com) (web or Android app) and ask "Was this made with Google AI?"

**What it proves:** whether Google's own AI (Gemini, Imagen, Nano Banana) made or edited it.
**What it can't prove:** anything about images from ChatGPT, Midjourney or other tools. A "no" from Gemini only rules out Google's AI.

## 4. Reverse image search

Search with the image itself on [Google Lens](https://lens.google.com) or [TinEye](https://tineye.com) and sort by oldest. You're looking for the **first time it appeared**. Often that's an AI art account, a post that says "made with Midjourney", or the original, labeled file.

**What it proves:** the image's history. This catches most fakes that go viral, because the original creator usually said what it was.
**What it can't prove:** anything if the image is new and nobody has posted it before.

## 5. Look closely, but don't trust your eyes alone

Zoom in and check the places AI still slips:

- **Text** on signs, shirts and labels: letters that almost spell something.
- **Small repeated things**: fingers, teeth, earrings, buttons, fence posts.
- **Physics**: shadows going two ways, reflections that don't match, hair merging into the background.
- **Too perfect**: plastic-smooth skin, studio lighting at a "random" street scene.

**What it proves:** a clear mistake is a strong hint. But newer models make far fewer of them, and real photos have odd details too. Use this to decide where to dig, not as a verdict.

## 6. Check who posted it and why

Ask the old questions. Who posted it first? Do they post AI art? Do trusted news outlets show the same scene from other angles? Is it the kind of image built to make you angry or to share fast? A real event almost always has more than one photo from more than one person.

## What about AI detector websites?

Sites that analyze the pixels and give a "92% AI" score are guessing with their own AI model. They can be useful as one more opinion, but they make mistakes in both directions, and a score isn't evidence you can show anyone. Labels, SynthID and an image's history are evidence.

## The 2-minute routine for a viral image

| Step | Time | Catches |
|---|---|---|
| Drop the original file in the [AI image checker](/tools/ai-image-checker/) | 10 s | Images straight from ChatGPT, Gemini, Firefly, Midjourney, Stable Diffusion |
| Reverse image search, sort by oldest | 30 s | Old photos, AI art reposted as "news" |
| About this image in Google | 20 s | First appearance, AI labels Google read |
| Ask Gemini about SynthID | 30 s | Google AI images, even screenshots |
| Zoom into text, hands, shadows | 30 s | Older or cheaper AI models |

If every check comes up empty, the honest answer is "unknown", not "real". That's fine. Just don't share it as fact.

Sources: [Google: AI image verification in the Gemini app](https://blog.google/technology/ai/ai-image-verification-gemini-app/), [Gemini Help: verify AI-generated images](https://support.google.com/gemini/answer/16722517), [Google: C2PA in About this image](https://blog.google/technology/ai/google-gen-ai-content-transparency-c2pa/), [OpenAI: C2PA in ChatGPT images](https://help.openai.com/en/articles/8912793), [Meta: labeling AI-generated images](https://about.fb.com/news/2024/02/labeling-ai-generated-images-on-facebook-instagram-and-threads/), [IPTC digital source types](https://cv.iptc.org/newscodes/digitalsourcetype/).
