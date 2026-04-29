with open('docker-compose.yml', 'r', encoding='utf-8') as f: text=f.read()  ; echo idx = text.find('        employee-service:')  ; echo print(repr(text[idx:idx+300]))  ; python get_gateway.py
