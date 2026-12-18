---
title: "Why the AI Label Disappears From Images (We Tested It)"
description: "We took an image labeled as made by ChatGPT, then resized it, re-saved it and screenshotted it. Every copy lost the label. Here's why, and how to keep it."
date: 2026-12-19
tool: /tools/ai-image-checker/
emoji: 🫥
tldr: "AI labels live in the file's **metadata**, not in the picture. Anything that makes a new file from the pixels throws them away. | In our test, an image labeled **"made by generative AI, signed by OpenAI"** lost the label every time: resized, re-saved as JPEG, PNG or WebP, or screenshotted. | Social and messaging apps re-save your uploads, so **most images you see online have no label left**. | So "no AI label" never means "real". To keep a label, share the **original file**, not a screenshot."
---

You download an image from ChatGPT, drop it into an [AI image checker](/tools/ai-image-checker/), and it says "made by generative AI, signed by OpenAI". Your friend checks the same picture from your WhatsApp message and gets "no metadata at all". Same image, different answer. Here's what happened.

## Where the label actually lives

An image file holds two things: the **pixels** you see, and **metadata**, a bundle of notes about the picture. Camera model, date, copyright, and now AI labels all go in the metadata. The two common AI labels are:

- **Content Credentials (C2PA):** a signed record of which tool made the image and how. ChatGPT, Gemini, Adobe Firefly and others add it.
- **The IPTC AI tag:** a "made by generative AI" note used by Meta AI, Midjourney and Google Photos.

The key point: these notes are stored **next to** the pixels, not inside them. Any app that reads the pixels and saves a new file only carries the notes over if it chooses to, and most don't.

## Our test: five ways to lose a label

We took a JPEG carrying a real OpenAI Content Credentials record ("made by generative AI", made with ChatGPT, signed by OpenAI). Then we did what apps do every day to images, using the same browser image functions many web apps use, and checked each copy with our [AI image checker](/tools/ai-image-checker/):

| What we did | File size | AI label? |
|---|---|---|
| Original download | 68 KB | ✅ Made by generative AI (ChatGPT, signed by OpenAI) |
| Resized and saved as JPEG | 19 KB | ❌ No metadata at all |
| Resized and saved as PNG | 158 KB | ❌ No metadata at all |
| Resized and saved as WebP | 9 KB | ❌ No metadata at all |
| Screenshot | 277 KB | ❌ No metadata at all |

Every copy looked the same as the original. None of them kept the label, or any metadata at all.

## Why apps throw the label away

- **Social media and messaging apps re-save your upload.** They shrink and recompress images to save bandwidth, which makes a new file. Most also strip metadata on purpose, because it can contain private things like the GPS location where a photo was taken.
- **Screenshots are brand-new images.** Your phone records what's on the screen. It has no idea the picture came from a file with a label.
- **Editors only keep what they understand.** Photoshop and Lightroom support Content Credentials. Many other editors and filter apps don't, and save without them.
- **Content Credentials are tied to the exact file.** The signed record includes a fingerprint of the file. Change the pixels and a careful app knows the old record no longer fits.

Some platforms do read the labels when you upload. Meta, for example, says it uses C2PA and IPTC labels to add its "AI info" tag on Facebook, Instagram and Threads. But the copy other people see or download is a re-saved file, and platforms don't promise to keep the metadata in it.

## What survives: invisible watermarks

Some AI companies also hide a watermark in the **pixels**. Google's **SynthID** is built to survive screenshots, resizing and compression. You can't read it from metadata (our tool can't either), but the [Gemini app can check for it](/blog/how-to-tell-if-image-is-ai/): upload the image and ask "Was this made with Google AI?" It only detects images from Google's own AI.

## How to keep an AI label when you share

If you make AI images and want people to know (or you work somewhere that requires it):

- **Share the original file**: as an email attachment, a cloud-drive link, or "send as document/file" in a chat app, instead of as a photo.
- **Don't screenshot** an AI image to share it.
- **Edit in apps that support Content Credentials** if you edit at all.
- **Say it in words too.** A caption like "made with ChatGPT" survives every re-save.

## What this means when you check an image

When a checker finds an AI label, that's strong evidence. When it finds **nothing**, it usually just means the file was re-saved somewhere along the way. That's why our checker says "no AI label found does not mean the image is real", and why you should follow up with a reverse image search and the other checks in our guide on [how to tell if an image is AI-generated](/blog/how-to-tell-if-image-is-ai/).

Sources: [C2PA specification](https://spec.c2pa.org/specifications/specifications/2.2/specs/C2PA_Specification.html), [OpenAI: C2PA in ChatGPT images](https://help.openai.com/en/articles/8912793), [Meta: labeling AI-generated images](https://about.fb.com/news/2024/02/labeling-ai-generated-images-on-facebook-instagram-and-threads/), [Google: AI image verification in the Gemini app](https://blog.google/technology/ai/ai-image-verification-gemini-app/), [IPTC: AI disclosure on social media](https://iptc.org/news/ai-disclosure-on-social-media-a-work-in-progress/). Test run on December 19, 2026, with Chrome's canvas re-encoder and a full-page screenshot.
