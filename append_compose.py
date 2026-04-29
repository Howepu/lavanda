with open('docker-compose.yml', 'r', encoding='utf-8') as f:
    text = f.read()

snippet = '''
  # Notification Service  уведомления
  notification-service:
    build:
      context: .
      dockerfile: notification-service/Dockerfile
    container_name: lavanda-notification
    restart: unless-stopped
    environment:
      JAVA_TOOL_OPTIONS: "-Xmx256m -Xms128m"
      DB_HOST: postgres
      DB_PORT: 5432
      DB_NAME: lavanda
      DB_USERNAME: lavanda_user
      DB_PASSWORD: lavanda_password
      KAFKA_BOOTSTRAP_SERVERS: kafka:9092
      MAILTRAP_USERNAME: "${MAILTRAP_USERNAME:}"
      MAILTRAP_PASSWORD: "${MAILTRAP_PASSWORD:}"
      TELEGRAM_BOT_TOKEN: "${TELEGRAM_BOT_TOKEN:}"
      TELEGRAM_CHAT_ID: "${TELEGRAM_CHAT_ID:}"
    ports:
      - "8089:8084"
    networks:
      - lavanda-network
    depends_on:
      postgres:
        condition: service_healthy
      kafka:
        condition: service_healthy
      redis:
        condition: service_healthy
    healthcheck:
      test: ["CMD-SHELL", "wget -qO- http://localhost:8084/actuator/health || exit 1"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
'''

# Find '  bouquet-service:' and insert before it
idx = text.find('  bouquet-service:')
text = text[:idx] + snippet + '\n' + text[idx:]

# Find gateway-service depends_on discount-service and add notification-service
idx2 = text.find('        discount-service:')
idx2_end = text.find('\n', text.find('\n', idx2) + 1)
text = text[:idx2_end] + '''
        notification-service:
          condition: service_healthy''' + text[idx2_end:]

# Also add NOTIFICATION_HOST: notification-service to gateway-service environment
idx3 = text.find('        DISCOUNT_HOST: discount-service')
idx3_end = text.find('\n', idx3)
text = text[:idx3_end] + '\n        NOTIFICATION_HOST: notification-service' + text[idx3_end:]


with open('docker-compose.yml', 'w', encoding='utf-8') as f:
    f.write(text)
