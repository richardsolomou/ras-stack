# syntax=docker/dockerfile:1
ARG CADDY_VERSION=2.11.4
ARG CENTRIFUGO_VERSION=6.9.6

FROM --platform=$BUILDPLATFORM golang:1.26.12-alpine@sha256:d34389256c71ba781b9caf896befc399bc5327885fe91de8d3edf449a6c04b2c AS centrifugo
ARG TARGETOS
ARG TARGETARCH
ARG CENTRIFUGO_VERSION
ARG CENTRIFUGO_COMMIT=f2e575ffe83c62d9b277602bfcce40cf0c2dc9fb
ARG CENTRIFUGO_SOURCE_SHA256=a3f201cbfc8c26af20f9a0b0894166f2782c68073a034e017cd2ba65830fc9ba
WORKDIR /src
RUN wget -q "https://github.com/centrifugal/centrifugo/archive/${CENTRIFUGO_COMMIT}.tar.gz" -O source.tar.gz \
    && echo "${CENTRIFUGO_SOURCE_SHA256}  source.tar.gz" | sha256sum -c - \
    && tar -xzf source.tar.gz \
    && cd "centrifugo-${CENTRIFUGO_COMMIT}" \
    && go get google.golang.org/grpc@v1.83.2 golang.org/x/crypto@v0.60.0 golang.org/x/net@v0.64.0 github.com/klauspost/compress@v1.20.2 \
    && CGO_ENABLED=0 GOOS="$TARGETOS" GOARCH="$TARGETARCH" go build -trimpath -ldflags="-s -w -X github.com/centrifugal/centrifugo/v6/internal/build.Version=${CENTRIFUGO_VERSION}" -o /out/centrifugo . \
    && cp LICENSE /out/CENTRIFUGO-LICENSE

FROM --platform=$BUILDPLATFORM golang:1.26.12-alpine@sha256:d34389256c71ba781b9caf896befc399bc5327885fe91de8d3edf449a6c04b2c AS caddy
ARG TARGETOS
ARG TARGETARCH
ARG CADDY_VERSION
ARG CADDY_SOURCE_SHA256=2c3d02078286a6282cdb4d1d8744077788d556659dac0b64d8ed5886a7e5aeb9
WORKDIR /src
RUN wget -q "https://github.com/caddyserver/caddy/archive/refs/tags/v${CADDY_VERSION}.tar.gz" -O source.tar.gz \
    && echo "${CADDY_SOURCE_SHA256}  source.tar.gz" | sha256sum -c - \
    && tar -xzf source.tar.gz \
    && cd "caddy-${CADDY_VERSION}" \
    && go get google.golang.org/grpc@v1.83.2 golang.org/x/text@v0.44.0 golang.org/x/crypto@v0.60.0 golang.org/x/net@v0.64.0 github.com/klauspost/compress@v1.20.2 github.com/go-jose/go-jose/v4@v4.1.6 github.com/grpc-ecosystem/grpc-gateway/v2@v2.29.0 github.com/go-chi/chi/v5@v5.4.0 \
    && CGO_ENABLED=0 GOOS="$TARGETOS" GOARCH="$TARGETARCH" go build -trimpath -ldflags="-s -w -X github.com/caddyserver/caddy/v2.CustomVersion=v${CADDY_VERSION}" -o /out/caddy ./cmd/caddy \
    && cp LICENSE /out/CADDY-LICENSE

FROM scratch
ARG RUNTIME_VERSION=1.0.12
ARG CADDY_VERSION
ARG CENTRIFUGO_VERSION
LABEL org.opencontainers.image.title="ras-stack runtime binaries" \
      org.opencontainers.image.description="Verified static Caddy and Centrifugo binaries for ras-stack applications." \
      org.opencontainers.image.source="https://github.com/richardsolomou/ras-stack" \
      org.opencontainers.image.licenses="Apache-2.0" \
      org.opencontainers.image.version="${RUNTIME_VERSION}" \
      dev.ras-stack.caddy.version="${CADDY_VERSION}" \
      dev.ras-stack.centrifugo.version="${CENTRIFUGO_VERSION}"
COPY --from=caddy /out/caddy /usr/local/bin/caddy
COPY --from=centrifugo /out/centrifugo /usr/local/bin/centrifugo
COPY --from=caddy /out/CADDY-LICENSE /licenses/CADDY-LICENSE
COPY --from=centrifugo /out/CENTRIFUGO-LICENSE /licenses/CENTRIFUGO-LICENSE
