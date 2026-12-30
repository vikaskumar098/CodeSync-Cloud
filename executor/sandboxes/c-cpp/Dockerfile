FROM alpine:3.20

RUN apk add --no-cache gcc g++ musl-dev

COPY run.sh /runner/run.sh
RUN sed -i 's/\r$//' /runner/run.sh && chmod 0555 /runner/run.sh && mkdir -p /tmp/work && chown 65534:65534 /tmp/work

USER 65534:65534
WORKDIR /tmp
ENTRYPOINT ["/bin/sh", "/runner/run.sh"]
