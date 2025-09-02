from flask import Flask, request, jsonify, send_from_directory
import os, datetime, sqlite3, requests
from dotenv import load_dotenv
load_dotenv()
app = Flask(__name__, static_folder='.', static_url_path='')
DB_FILE = 'flashcards.db'
def init_db():
    conn = sqlite3.connect(DB_FILE)
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS flashcards (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question TEXT NOT NULL,
            answer TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    ''')
    conn.commit()
    conn.close()
init_db()
HF_API_TOKEN = os.getenv('HF_API_TOKEN','your_token_here')
HF_MODEL = 'google/flan-t5-base'
HF_HEADERS = {'Authorization': f'Bearer {HF_API_TOKEN}'}
def call_hf_api(notes, qty=5):
    prompt = f'Generate {qty} quiz questions from the following text:\n{notes}'
    payload = {'inputs': prompt, 'parameters': {'max_new_tokens': 150}}
    response = requests.post(f'https://api-inference.huggingface.co/models/{HF_MODEL}', headers=HF_HEADERS, json=payload, timeout=30)
    response.raise_for_status()
    output = response.json()
    texts = [o.get('generated_text','') for o in output]
    return texts
@app.route('/')
def index():
    return send_from_directory('.', 'index.html')
@app.route('/generate', methods=['POST'])
def generate_flashcards():
    data = request.get_json() or {}
    notes = data.get('notes','').strip()
    qty = int(data.get('qty',5))
    if not notes: return jsonify({'error':'No text provided'}),400
    try:
        questions = call_hf_api(notes, qty)
        flashcards = [{'question': q, 'answer': 'AI-generated answer'} for q in questions]
        return jsonify({'cards': flashcards})
    except Exception as e:
        print('HF API error:', e)
        return jsonify({'error':'AI generation failed'}),500
@app.route('/save_card', methods=['POST'])
def save_card():
    data = request.get_json() or {}
    q = data.get('question','').strip()
    a = data.get('answer','').strip()
    if not (q and a): return jsonify({'error':'missing fields'}),400
    try:
        conn = sqlite3.connect(DB_FILE)
        c = conn.cursor()
        c.execute('INSERT INTO flashcards (question, answer, created_at) VALUES (?, ?, ?)', (q, a, datetime.datetime.utcnow().isoformat()))
        conn.commit()
        return jsonify({'status':'ok'})
    except Exception as e:
        print('DB save error:', e)
        return jsonify({'error':'db_error'}),500
    finally:
        conn.close()
if __name__=='__main__':
    app.run(debug=True, port=5000)
