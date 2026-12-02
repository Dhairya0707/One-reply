invoke_url='https://integrate.api.nvidia.com/v1/chat/completions'

payload=$(cat <<'JSON'
{
"model": "nvidia/nemotron-3.5-super-vl-120b-a12b",
"messages": [{"role":"user","content":[{"type":"text","text":"Read the traffic sign in this image. What does it say, and what color is the sign?"},{"type":"image_url","image_url":{"url":"https://assets.ngc.nvidia.com/products/api-catalog/phi-3-5-vision/example1a.jpg"}}]}],
"temperature": 1,
"top_p": 0.95,
"max_tokens": 16384,

"parallel_tool_calls": true,

"seed": 42,
"chat_template_kwargs": {"enable_thinking":true},
"stream": true
}
JSON
)

printf 'header = "Authorization: Bearer %s"\n' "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" | \
curl --fail-with-body --config - -sS -N \
 --request POST \
 --url "$invoke_url" \
  --header "Accept: application/json" \
  --header "Content-Type: application/json" \
  --data "$payload"

invoke_url='https://integrate.api.nvidia.com/v1/chat/completions'

payload=$(cat <<'JSON'
{
"model": "nvidia/nemotron-3.5-lightning-30b-a3b",
"messages": [{"role":"user","content":"Write a limerick about the wonders of GPU computing."}],
"temperature": 1,
"top_p": 0.95,
"max_tokens": 16384,
"reasoning_budget": 16384,
"chat_template_kwargs": {"enable_thinking":true},
"stream": true
}
JSON
)

curl -sS -N \
 --request POST \
 --url "$invoke_url" \
  --header "Authorization: Bearer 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" \
  --header "Accept: application/json" \
  --header "Content-Type: application/json" \
  --data "$payload"
