const modelId = 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC';
const status = document.getElementById('status');
const load = document.getElementById('load');
const send = document.getElementById('send');
const prompt = document.getElementById('prompt');
const form = document.getElementById('form');
const history = document.getElementById('history');
let engine = null;
let busy = false;
let messages = [];

function message(role, text) {
  const p = document.createElement('p');
  const label = document.createElement('strong');
  const content = document.createElement('span');
  label.textContent = role;
  content.textContent = text;
  p.append(label, content);
  history.append(p);
  history.scrollTop = history.scrollHeight;
  return content;
}

load.addEventListener('click', async () => {
  if (busy || engine) return;
  if (!navigator.gpu) {
    status.textContent = 'WEBGPU UNAVAILABLE · Use a supported browser and device.';
    return;
  }
  busy = true;
  load.disabled = true;
  status.textContent = 'CHECKING WEBGPU…';
  try {
    if (!await navigator.gpu.requestAdapter()) throw new Error('No WebGPU adapter available.');
    status.textContent = 'LOADING LOCAL MODEL…';
    const webllm = await import('../teologia/vendor/webllm/web-llm.js');
    engine = await webllm.CreateMLCEngine(modelId, {
      initProgressCallback: progress => {
        status.textContent = progress.text || 'Loading model…';
      }
    });
    status.textContent = 'READY · QWEN 2.5 0.5B';
    history.replaceChildren();
    message('VÆPORT', 'Ready. Ask me something.');
    prompt.disabled = false;
    send.disabled = false;
    load.textContent = 'MODEL LOADED';
    prompt.focus();
  } catch (error) {
    status.textContent = `LOAD FAILED · ${error.message || String(error)}`;
    load.disabled = false;
    load.textContent = 'RETRY LOAD';
  } finally {
    busy = false;
  }
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const text = prompt.value.trim();
  if (!engine || busy || !text) return;
  busy = true;
  prompt.disabled = true;
  send.disabled = true;
  status.textContent = 'GENERATING…';
  prompt.value = '';
  message('YOU', text);
  const answer = message('LOCAL MODEL', '');
  const request = [...messages, {role: 'user', content: text}];
  let output = '';
  try {
    const stream = await engine.chat.completions.create({
      messages: request,
      stream: true,
      max_tokens: 256
    });
    for await (const chunk of stream) {
      output += chunk.choices?.[0]?.delta?.content || '';
      answer.textContent = output;
      history.scrollTop = history.scrollHeight;
    }
    if (!output.trim()) throw new Error('The model returned an empty response.');
    messages = [...request, {role: 'assistant', content: output}];
    status.textContent = 'READY · QWEN 2.5 0.5B';
  } catch (error) {
    answer.textContent = output ? `${output}\n\n[Response incomplete.]` : '[No response.]';
    status.textContent = `GENERATION FAILED · ${error.message || String(error)}`;
  } finally {
    busy = false;
    prompt.disabled = false;
    send.disabled = false;
    prompt.focus();
  }
});
