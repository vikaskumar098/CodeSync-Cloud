FROM golang:1.22-alpine

ENV CGO_ENABLED=0
ENV GO111MODULE=off
ENV GOCACHE=/opt/gocache
ENV GOPATH=/opt/gopath

# Pre-warm Go stdlib build cache once at image build time (immutable at runtime under --read-only)
RUN mkdir -p /opt/gocache /opt/gopath \
  && go build fmt os bufio strings strconv math sort time io bytes errors encoding/json regexp \
  && chmod -R a+rX /opt/gocache /opt/gopath

COPY run.sh /runner/run.sh
RUN sed -i 's/\r$//' /runner/run.sh && chmod 0555 /runner/run.sh && mkdir -p /tmp/work && chown 65534:65534 /tmp/work

USER 65534:65534
WORKDIR /tmp
ENTRYPOINT ["/bin/sh", "/runner/run.sh"]
