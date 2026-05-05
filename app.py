from flask import Flask, request, jsonify, render_template
from urllib.parse import urlparse
import re

app = Flask(__name__)

SUSPICIOUS_KEYWORDS = ["login", "verify", "update", "bank", "secure"]


def analyze_url(url: str) -> dict:
    parsed = urlparse(url if "://" in url else f"http://{url}")
    scheme = parsed.scheme.lower()
    hostname = parsed.hostname or ""
    path = parsed.path or ""
    query = parsed.query or ""

    https = scheme == "https"
    has_ip = bool(re.match(r"^\d{1,3}(?:\.\d{1,3}){3}$", hostname))
    length = len(url)
    length_flag = "normal" if length <= 75 else "suspicious"
    keyword_hits = [kw for kw in SUSPICIOUS_KEYWORDS if kw in url.lower()]
    dots = hostname.count('.')
    special_chars = {
        "at_sign": "@" in url,
        "double_slash": url.count("//") > 1,
        "dash": "-" in hostname,
    }

    score = 100
    if not https:
        score -= 25
    if has_ip:
        score -= 20
    if length > 75:
        score -= 15
    if keyword_hits:
        score -= min(25, 5 * len(keyword_hits))
    if dots >= 3:
        score -= 10
    if special_chars["at_sign"]:
        score -= 20
    if special_chars["double_slash"]:
        score -= 10

    score = max(0, min(100, score))
    if score >= 75:
        verdict = "Safe"
    elif score >= 45:
        verdict = "Suspicious"
    else:
        verdict = "Dangerous"

    return {
        "score": score,
        "verdict": verdict,
        "details": {
            "https": https,
            "ip_address": has_ip,
            "length": length_flag,
            "keywords": keyword_hits,
            "dots": dots,
            "special_chars": special_chars,
            "parsed_url": parsed.geturl(),
        },
    }


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/check-url', methods=['POST'])
def check_url():
    data = request.get_json(silent=True) or {}
    url = data.get('url', '').strip()

    if not url:
        return jsonify({"error": "Missing URL."}), 400

    result = analyze_url(url)
    return jsonify(result)


if __name__ == '__main__':
    app.run(debug=True)
