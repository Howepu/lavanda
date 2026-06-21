FROM maven:3.9-eclipse-temurin-21-alpine AS builder
WORKDIR /build
COPY pom.xml .
COPY procurement-service/pom.xml procurement-service/
RUN mvn install -N -B -q
RUN mvn -f procurement-service/pom.xml -B -q -DskipTests dependency:go-offline || true

COPY procurement-service/src procurement-service/src/
RUN mvn -f procurement-service/pom.xml -B -DskipTests package

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S lavanda && adduser -S lavanda -G lavanda
COPY --from=builder /build/procurement-service/target/procurement-service-0.0.1-SNAPSHOT.jar app.jar
RUN chown lavanda:lavanda app.jar

USER lavanda
EXPOSE 8087

HEALTHCHECK --interval=30s --timeout=3s --start-period=60s --retries=3 \
  CMD wget -qO- http://localhost:8087/procurement-service/actuator/health || exit 1

ENTRYPOINT ["java", "-jar", "app.jar"]
