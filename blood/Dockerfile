# Blood 0.0.28 pede Clang 16+ e glibc. Trixie atende os dois. wasm-ld vem do lld.
FROM debian:trixie-slim AS builder
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates clang curl git lld tar \
  && rm -rf /var/lib/apt/lists/*

ARG BLOOD_VERSION=0.0.28
ARG BLOOD_SHA256=6722f48ec0407017595c0539682077132385607710f1657e3766884a6483365b
RUN curl -fsSL -o /tmp/blood.tgz "https://github.com/anomalyco/blood/releases/download/v${BLOOD_VERSION}/blood-${BLOOD_VERSION}-linux-x86_64.tar.gz" \
  && echo "${BLOOD_SHA256}  /tmp/blood.tgz" | sha256sum -c \
  && mkdir -p /opt/blood /out \
  && tar -xzf /tmp/blood.tgz -C /opt/blood \
  && rm /tmp/blood.tgz
ENV PATH="/opt/blood:${PATH}"
ENV BLOOD_WASM_LD=/usr/bin/wasm-ld

WORKDIR /src
COPY . /src
RUN blood pkg fetch \
  && blood build archive.wasm --target wasm32-unknown-unknown --release --emit cdylib -o public/archive.wasm \
  && blood build archive.server.main -o /out/nmsarchive

FROM debian:trixie-slim AS runner
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates wget \
  && rm -rf /var/lib/apt/lists/* \
  && useradd --uid 1000 --create-home --shell /usr/sbin/nologin nms

COPY --from=builder /out/nmsarchive /app/nmsarchive
COPY --from=builder /src/public /app/public
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh /app/nmsarchive \
  && mkdir -p /app/data/backups /app/data/screenshots \
  && chown -R nms:nms /app

WORKDIR /app
USER nms
ENV PORT=3000
ENV HOST=0.0.0.0
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

ENTRYPOINT ["/app/docker-entrypoint.sh"]
