#!/usr/bin/env python3
"""
OneReply Benchmark: Testing NVIDIA Nemotron-3-Nano-Omni-30B-A3B-Reasoning
Compare reasoning trace, output format, human tone, and speed against OneReply requirements.
"""

import os
import sys
import time
import json
import requests

# 1. API Configuration
# Pass via env var NVIDIA_API_KEY or CLI arg or edit below
API_KEY = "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"
if not API_KEY and len(sys.argv) > 1:
    API_KEY = sys.argv[1]

INVOKE_URL = "https://integrate.api.nvidia.com/v1/chat/completions"
MODEL_NAME = "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning"

# 2. Test Cases
SAMPLE_IMAGE = "https://assets.ngc.nvidia.com/products/api-catalog/phi-3-5-vision/example1b.jpg"

ONEREPLY_SYSTEM_PROMPT = """You are an expert X (Twitter) reply writer. Write ONE authentic, human reply.

POST: "Just deployed this to prod, feeling great!" by @dev_dan
MEDIA CONTEXT: Author attached an image. React naturally to this visual punchline.
TONE: Witty, light humor, dry irony, playful banter.
LENGTH: Under 180 characters.
EMOJI: Max 1 natural conversational emoji. No hype emojis (🤝, ✨, 🚀).
ANTI-AI: No em dashes (—). No buzzwords (delve, testament, tapestry, landscape). No generic praise.

OUTPUT FORMAT:
Return EXACTLY these five lines:
MOOD: [one lowercase word]
FIT: [High fit | Okay fit | Unfit]
TAKEAWAY: [4-8 word takeaway]
INTENT: [Perspective | Take | Analogy | Question]
REPLY: [reply text]"""


def run_nemotron_test(prompt, image_url, reasoning_budget=512, max_tokens=1024, temperature=0.6):
    if not API_KEY:
        print("ERROR: No API_KEY provided.")
        print("Usage: python3 scripts/test_nemotron.py <YOUR_NVIDIA_API_KEY>")
        print("Or: export NVIDIA_API_KEY='nvapi-...'")
        return None

    headers = {
        "Authorization": f"Bearer {API_KEY}",
        "Accept": "application/json",
        "Content-Type": "application/json",
    }

    content_payload = [{"type": "text", "text": prompt}]
    if image_url:
        content_payload.append({"type": "image_url", "image_url": {"url": image_url}})

    payload = {
        "model": MODEL_NAME,
        "messages": [
            {
                "role": "user",
                "content": content_payload,
            }
        ],
        "max_tokens": max_tokens,
        "reasoning_budget": reasoning_budget,
        "stream": False,
        "temperature": temperature,
        "top_p": 0.95,
    }

    print(f"\n{'='*70}")
    print(f"🚀 Running test: reasoning_budget={reasoning_budget}, max_tokens={max_tokens}...")
    start_time = time.perf_counter()
    response = requests.post(INVOKE_URL, headers=headers, json=payload)
    elapsed_time = time.perf_counter() - start_time

    if not response.ok:
        print(f"❌ Error {response.status_code}: {response.text}")
        return None

    data = response.json()
    message = data["choices"][0]["message"]
    answer = message.get("content", "")
    reasoning = message.get("reasoning_content")
    finish_reason = data["choices"][0].get("finish_reason")

    usage = data.get("usage", {})
    prompt_tokens = usage.get("prompt_tokens", 0)
    completion_tokens = usage.get("completion_tokens", 0)
    total_tokens = usage.get("total_tokens", 0)
    reasoning_tokens = usage.get("completion_tokens_details", {}).get("reasoning_tokens", 0)
    tokens_per_sec = completion_tokens / elapsed_time if elapsed_time > 0 else 0

    print(f"⏱️  Time Taken:       {elapsed_time:.2f}s ({elapsed_time * 1000:.0f} ms)")
    print(f"⚡ Speed:            {tokens_per_sec:.1f} tokens/sec")
    print(f"📊 Tokens:           {total_tokens} total ({prompt_tokens} prompt, {completion_tokens} completion [incl. {reasoning_tokens} reasoning])")
    print(f"🛑 Stop Reason:      {finish_reason}")
    print(f"{'-'*70}")

    if reasoning:
        print("🧠 REASONING TRACE (Internal monologue):")
        print(reasoning.strip())
        print(f"{'-'*70}")

    print("💬 FINAL ANSWER / EXTENSION OUTPUT:")
    print(answer.strip())
    print(f"{'='*70}\n")

    return {
        "answer": answer,
        "reasoning": reasoning,
        "elapsed": elapsed_time,
        "tokens_per_sec": tokens_per_sec,
        "reasoning_tokens": reasoning_tokens,
    }


if __name__ == "__main__":
    if not API_KEY or API_KEY == "apikey":
        print("\n⚠️  Please supply your NVIDIA NIM API Key!")
        print("Get your free key from: https://build.nvidia.com/nvidia/nemotron-3-nano-omni-30b-a3b-reasoning")
        print("Run:")
        print("  python3 scripts/test_nemotron.py nvapi-YOUR_KEY_HERE\n")
        sys.exit(1)

    print("1️⃣ Testing Simple Vision Perception ('What is in this image?')")
    run_nemotron_test("What is in this image?", SAMPLE_IMAGE, reasoning_budget=512)

    print("2️⃣ Testing OneReply Twitter Reply Engine (Tweet + Image Context)")
    run_nemotron_test(ONEREPLY_SYSTEM_PROMPT, SAMPLE_IMAGE, reasoning_budget=512)
