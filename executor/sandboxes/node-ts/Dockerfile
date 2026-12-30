FROM node:20-alpine

RUN npm install -g typescript@5.7.3 @types/node@20.17.16 && npm cache clean --force

COPY run.sh /runner/run.sh
RUN sed -i 's/\r$//' /runner/run.sh && chmod 0555 /runner/run.sh && mkdir -p /tmp/work && chown 65534:65534 /tmp/work

ENV NODE_PATH=/usr/local/lib/node_modules

USER 65534:65534
WORKDIR /tmp
ENTRYPOINT ["/bin/sh", "/runner/run.sh"]
