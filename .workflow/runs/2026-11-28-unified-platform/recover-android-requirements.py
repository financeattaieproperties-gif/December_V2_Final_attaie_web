import json
import re
import sys
from pathlib import Path

SEEN_TURNS = set()
MASTER_ONLY = '--master-prompt' in sys.argv

def recover_cached_chat(obj, source_line, depth=0):
    if depth > 14:
        return
    if isinstance(obj,str):
        if obj.lstrip().startswith(('{','[')):
            try:
                recover_cached_chat(json.loads(obj), source_line, depth+1)
            except (ValueError,TypeError):
                pass
        return
    if isinstance(obj,list):
        for value in obj:
            recover_cached_chat(value,source_line,depth+1)
    elif isinstance(obj,dict):
        if obj.get('thread',{}).get('id')=='6b082b34-9528-83eb-a1f6-4acebe4fbb39' and 'turns' in obj:
            for turn in obj['turns']:
                if turn['id'] in SEEN_TURNS:
                    continue
                SEEN_TURNS.add(turn['id'])
                if MASTER_ONLY:
                    if turn['id']=='2910888f-8ff8-44b6-ba83-41926bb07e8a':
                        for item in turn.get('items',[]):
                            if item.get('type')=='agentMessage':
                                print(item.get('text',''))
                    continue
                print('CACHED SOURCE CHAT',json.dumps({'line':source_line,'turn':turn['id'],'startedAt':turn.get('startedAt')},ensure_ascii=False))
                for item in turn.get('items',[]):
                    if item.get('type')=='userMessage':
                        text=clean('\n'.join(x.get('text','') for x in item.get('content',[]) if x.get('type')=='text'))
                        print('USER',text[:7500])
                    elif item.get('type')=='agentMessage':
                        text=item.get('text','')
                        if re.search('landing|carousel|signature|font|logo|hero|46 screens|architectural|brand',text,re.I):
                            print('ASSISTANT PROPOSAL',text[:8000])
            return
        for value in obj.values():
            recover_cached_chat(value,source_line,depth+1)

SESSION_ROOT = Path('C:/Users/RoheenAhmadi/.codex/sessions')
TARGETS = {
    '01a223b0-7426-72c0-b34a-3d5d6a121815',
    '01a22368-8826-72a1-868c-3b32ae82808f',
    '01a21f09-055c-7c03-9f3b-819a6eaaaf68',
    '01a21eed-f0e9-7fe1-a802-c8f34aa0344a',
    '01a21b83-7e85-7d41-982c-938499956e33',
    '01a20e9d-d7cb-7852-a7e2-c5adc2327d4c',
}

def clean(text):
    text = re.sub(r'<ide-context>.*?</ide-context>', '', text, flags=re.S)
    text = re.sub(r'<environment_context>.*?</environment_context>', '', text, flags=re.S)
    text = re.sub(r'<permissions instructions>.*?</permissions instructions>', '', text, flags=re.S)
    text = re.sub(r'(?im)^.*(?:api[_ -]?key|password|secret|access[_ -]?token)\s*[:=]\s*[\'\"][^\n]+$', '[sensitive assignment omitted]', text)
    return text.strip()

for folder in [SESSION_ROOT/'2026/11/24', SESSION_ROOT/'2026/11/26', SESSION_ROOT/'2026/11/27', SESSION_ROOT/'2026/11/28']:
    for file in sorted(folder.glob('rollout-*.jsonl')):
        if not any(t in file.name for t in TARGETS):
            continue
        if not MASTER_ONLY:
            print('\nSOURCE', file.name)
        for number,line in enumerate(file.open(encoding='utf-8'),1):
            try:
                record=json.loads(line)
            except json.JSONDecodeError:
                continue
            payload=record.get('payload',{})
            if record.get('type')=='response_item' and payload.get('type') in ('custom_tool_call_output','function_call_output'):
                recover_cached_chat(payload.get('output'),number)
            if MASTER_ONLY:
                continue
            if record.get('type') != 'response_item' or payload.get('type') != 'message' or payload.get('role') != 'user':
                continue
            text=clean('\n'.join(c.get('text','') for c in payload.get('content',[]) if c.get('type') in ('input_text','text')))
            if not text or text.startswith('# AGENTS.md instructions'):
                continue
            if len(text)>14000:
                lines=text.splitlines()
                chosen=[(i+1,s) for i,s in enumerate(lines) if re.search(r'landing|homepage|home page|design|style|requirement|logo|color|font|customer|individual|company|agency|screen|flat|modern|header|footer|website',s,re.I)]
                text='[LONG MESSAGE: selected requirement/design lines]\n'+'\n'.join(f'{i}: {s[:550]}' for i,s in chosen[:50])
            print(json.dumps({'line':number,'timestamp':record.get('timestamp'),'message':text[:14000]},ensure_ascii=False))
