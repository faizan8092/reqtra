import React, { useEffect, useMemo, useState } from "react";
import styles from './ApiResponseViewer.module.css';

const toHumanBytes = (n) => {
  if (n == null || isNaN(n)) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  let v = Number(n);
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
};

const statusPillColor = (status) => {
  if (status == null) return "";
  if (status >= 200 && status < 300) return "ok";
  if (status >= 300 && status < 400) return "redirect";
  if (status >= 400 && status < 500) return "clientErr";
  if (status >= 500) return "serverErr";
  return "";
};

const highlightJSON = (val) => {
  try {
    const text =
      typeof val === "string" ? val : JSON.stringify(val, null, 2) ?? "";
    
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/("(\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g, 
        (match) => {
          let cls = "json-num";
          if (/^"/.test(match)) {
            if (/:$/.test(match)) {
              cls = "json-key";
            } else {
              cls = "json-string";
            }
          } else if (/true|false/.test(match)) {
            cls = "json-kw";
          } else if (/null/.test(match)) {
            cls = "json-kw";
          }
          return `<span class="${cls}">${match}</span>`;
        }
      );
  } catch {
    return String(val ?? "");
  }
};

// Generate collapsible JSON with line info
const generateJsonLines = (data, level = 0) => {
  const lines = [];
  const indent = '  '.repeat(level);
  
  const isObject = typeof data === 'object' && data !== null && !Array.isArray(data);
  const isArray = Array.isArray(data);
  
  if (!isObject && !isArray) {
    // Primitive value
    return [{
      content: typeof data === 'string' ? `"${data}"` : String(data),
      type: typeof data === 'string' ? 'string' : typeof data === 'number' ? 'number' : 'keyword',
      collapsible: false
    }];
  }
  
  const entries = isObject ? Object.entries(data) : data.map((item, idx) => [idx, item]);
  
  // Opening bracket
  lines.push({
    content: `${indent}${isArray ? '[' : '{'}`,
    type: 'bracket',
    collapsible: true,
    isOpening: true,
    isArray,
    itemCount: entries.length,
    collapsedContent: isArray ? `[${entries.length} items]` : `{${entries.length} keys}`
  });
  
  // Items
  entries.forEach(([key, value], idx) => {
    const isLast = idx === entries.length - 1;
    const valueIsObject = typeof value === 'object' && value !== null;
    
    if (valueIsObject) {
      const subLines = generateJsonLines(value, level + 1);
      const firstLine = subLines[0];
      
      lines.push({
        content: `${indent}  ${isArray ? '' : `"${key}": `}${firstLine.content}${isLast ? '' : ','}`,
        type: 'line',
        collapsible: true,
        isOpening: true,
        nestedLines: subLines.slice(1),
        hasKey: !isArray,
        keyName: key
      });
      
      subLines.slice(1).forEach(line => {
        lines.push({
          ...line,
          isNested: true,
          parentKey: key
        });
      });
    } else {
      const valueStr = typeof value === 'string' ? `"${value}"` : String(value);
      lines.push({
        content: `${indent}  ${isArray ? '' : `"${key}": `}${valueStr}${isLast ? '' : ','}`,
        type: typeof value === 'string' ? 'string' : typeof value === 'number' ? 'number' : 'keyword',
        collapsible: false
      });
    }
  });
  
  // Closing bracket
  lines.push({
    content: `${indent}${isArray ? ']' : '}'}`,
    type: 'bracket',
    collapsible: false,
    isClosing: true
  });
  
  return lines;
};

const addLineNumbers = (content) => {
  const lines = content.split('\n');
  return lines.map((line, index) => ({
    number: index + 1,
    content: line || ' '
  }));
};

const CheckIcon = (props) => (
  <svg viewBox="0 0 20 20" fill="currentColor" {...props}>
    <path
      fillRule="evenodd"
      d="M16.707 5.293a1 1 0 010 1.414l-7.25 7.25a1 1 0 01-1.414 0l-3-3a1 1 0 111.414-1.414l2.293 2.293 6.543-6.543a1 1 0 011.414 0z"
      clipRule="evenodd"
    />
  </svg>
);

const DocumentDuplicateIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path d="M16 1H6a2 2 0 00-2 2v12h2V3h10V1zm3 4H10a2 2 0 00-2 2v14a2 2 0 002 2h9a2 2 0 002-2V7a2 2 0 00-2-2zm0 16h-9V7h9v14z" />
  </svg>
);

export default function ApiResponseViewer({
  packet,
  data,
  onCopy,
  onClear,
  initialTab,
}) {
  const effective = useMemo(() => {
    const derived =
      data !== undefined
        ? typeof data === "string"
          ? { rawText: data }
          : { json: data }
        : {};

    const p = {
      status: undefined,
      statusText: "",
      responseTime: undefined,
      method: "",
      url: "",
      error: undefined,
      responseHeaders: {},
      requestHeaders: {},
      requestBodyPreview: undefined,
      ...derived,
      ...(packet || {}),
    };

    if (p.json == null && p.rawText == null && data != null) {
      try {
        p.json = data;
      } catch {
        p.rawText = String(data);
      }
    }

    return p;
  }, [packet, data]);

  const [tab, setTab] = useState(
    initialTab ?? (effective?.json != null ? "json" : "raw")
  );

  useEffect(() => {
    if (initialTab) {
      setTab(initialTab);
    } else {
      setTab(effective?.json != null ? "json" : "raw");
    }
  }, [effective?.json, effective?.rawText, initialTab]);

  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const t = setTimeout(() => setIsCopied(false), 1000);
    return () => clearTimeout(t);
  }, [isCopied]);

  const lengthHeader =
    effective?.responseHeaders?.["content-length"] ??
    effective?.responseHeaders?.["Content-Length"];
  const byteSize = (() => {
    if (lengthHeader) {
      const n = parseInt(lengthHeader, 10);
      return Number.isFinite(n) ? n : undefined;
    }
    const textSource =
      effective?.rawText ??
      (effective?.json != null ? JSON.stringify(effective.json) : undefined);
    if (typeof textSource === "string") {
      try {
        return new TextEncoder().encode(textSource).length;
      } catch {
        return textSource.length;
      }
    }
    return undefined;
  })();

  const copyText = useMemo(() => {
    if (tab === "json" && effective?.json != null) {
      try {
        return JSON.stringify(effective.json, null, 2);
      } catch {}
    }
    if (tab === "raw" && typeof effective?.rawText === "string") {
      return effective.rawText;
    }
    return effective?.json != null
      ? JSON.stringify(effective.json, null, 2)
      : typeof effective?.rawText === "string"
      ? effective.rawText
      : "";
  }, [tab, effective]);

  const handleCopy = () => {
    if (!copyText) return;
    onCopy?.(copyText);
    try {
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(copyText);
      }
    } catch {}
    setIsCopied(true);
  };

  const jsonContent = useMemo(() => {
    const text = effective?.json != null 
      ? JSON.stringify(effective.json, null, 2) 
      : effective?.rawText ?? "";
    return addLineNumbers(text);
  }, [effective?.json, effective?.rawText]);

  const rawContent = useMemo(() => {
    const text = typeof effective?.rawText === "string"
      ? effective.rawText
      : effective?.json != null
      ? JSON.stringify(effective.json, null, 2)
      : "";
    return addLineNumbers(text);
  }, [effective?.rawText, effective?.json]);

  const requestBodyContent = useMemo(() => {
    const text = typeof effective?.requestBodyPreview === "string"
      ? effective.requestBodyPreview
      : effective?.requestBodyPreview != null
      ? JSON.stringify(effective.requestBodyPreview, null, 2)
      : "";
    return addLineNumbers(text);
  }, [effective?.requestBodyPreview]);

  return (
    <div className={styles.respCard}>
      <div className={styles.respHeader}>
        <div className={styles.left}>
          <span
            className={`${styles.statusPill} ${styles[statusPillColor(
              effective?.status
            )] || ""}`}
          >
            {effective?.status ?? "—"} {effective?.statusText || ""}
          </span>
          <span className={styles.metaChip}>
            <strong>Time:</strong>{" "}
            {Math.round(effective?.responseTime ?? 0)} ms
          </span>
          <span className={styles.metaChip}>
            <strong>Size:</strong> {toHumanBytes(byteSize)}
          </span>
        </div>
        <div className={styles.right}>
          {onClear && (
            <button
              className={styles.ghostBtn}
              onClick={onClear}
              title="Clear"
              style={{ marginRight: 8 }}
            >
              Clear
            </button>
          )}
          <button
            className={`${styles.ghostBtn} ${isCopied ? styles.copied : ""}`}
            onClick={handleCopy}
            disabled={!copyText}
            title={isCopied ? "Copied!" : "Copy visible content"}
            style={{ transition: "all 0.2s ease-in-out", display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <div
              style={{
                transition: "transform 0.2s ease-in-out",
                transform: isCopied ? "scale(1.1)" : "scale(1)",
                display: "inline-flex",
              }}
            >
              {isCopied ? (
                <CheckIcon style={{ width: 16, height: 16 }} />
              ) : (
                <DocumentDuplicateIcon style={{ width: 16, height: 16 }} />
              )}
            </div>
            {isCopied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      {effective?.error && (
        <div className={styles.errorStrip}>
          <strong>Error:</strong> {String(effective.error)}
        </div>
      )}

      <div className={styles.tabBar}>
        <button
          className={`${styles.tabBtn} ${tab === "json" ? styles.tabActive : ""}`}
          onClick={() => setTab("json")}
          disabled={effective?.json == null && effective?.rawText == null}
          title={
            effective?.json == null && effective?.rawText == null
              ? "No body"
              : "Parsed JSON"
          }
        >
          JSON
        </button>
        <button
          className={`${styles.tabBtn} ${tab === "raw" ? styles.tabActive : ""}`}
          onClick={() => setTab("raw")}
        >
          Raw
        </button>
        <button
          className={`${styles.tabBtn} ${
            tab === "headers" ? styles.tabActive : ""
          }`}
          onClick={() => setTab("headers")}
        >
          Headers
        </button>
        <button
          className={`${styles.tabBtn} ${
            tab === "request" ? styles.tabActive : ""
          }`}
          onClick={() => setTab("request")}
        >
          Request
        </button>
      </div>

      <div className={styles.panel}>
        {tab === "json" && (
          <div className={styles.codeWrapper}>
            <div className={styles.lineNumbers}>
              {jsonContent.map((line) => (
                <div key={line.number} className={styles.lineNumber}>
                  {line.number}
                </div>
              ))}
            </div>
            <pre className={styles.codeBlock}>
              <code
                dangerouslySetInnerHTML={{
                  __html: highlightJSON(
                    effective?.json ?? effective?.rawText ?? ""
                  ),
                }}
              />
            </pre>
          </div>
        )}

        {tab === "raw" && (
          <div className={styles.codeWrapper}>
            <div className={styles.lineNumbers}>
              {rawContent.map((line) => (
                <div key={line.number} className={styles.lineNumber}>
                  {line.number}
                </div>
              ))}
            </div>
            <pre className={styles.codeBlock}>
              {typeof effective?.rawText === "string"
                ? effective.rawText
                : effective?.json != null
                ? JSON.stringify(effective.json, null, 2)
                : ""}
            </pre>
          </div>
        )}

        {tab === "headers" && (
          <div className={styles.kvGrid}>
            {Object.entries(effective?.responseHeaders || {}).map(([k, v]) => (
              <React.Fragment key={k}>
                <div className={styles.k}>{k}</div>
                <div className={styles.v}>{String(v)}</div>
              </React.Fragment>
            ))}
            {Object.keys(effective?.responseHeaders || {}).length === 0 && (
              <div className={styles.emptyNote}>No response headers</div>
            )}
          </div>
        )}

        {tab === "request" && (
          <div className={styles.reqPanel}>
            <div className={styles.reqGroup}>
              <div className={styles.reqTitle}>Request Headers</div>
              <div className={styles.kvGrid}>
                {Object.entries(effective?.requestHeaders || {}).map(
                  ([k, v]) => (
                    <React.Fragment key={k}>
                      <div className={styles.k}>{k}</div>
                      <div className={styles.v}>{String(v)}</div>
                    </React.Fragment>
                  )
                )}
                {Object.keys(effective?.requestHeaders || {}).length === 0 && (
                  <div className={styles.emptyNote}>No request headers</div>
                )}
              </div>
            </div>
            <div className={styles.reqGroup}>
              <div className={styles.reqTitle}>Request Body</div>
              {requestBodyContent.length > 0 && requestBodyContent[0].content.trim() !== '' ? (
                <div className={styles.codeWrapper}>
                  <div className={styles.lineNumbers}>
                    {requestBodyContent.map((line) => (
                      <div key={line.number} className={styles.lineNumber}>
                        {line.number}
                      </div>
                    ))}
                  </div>
                  <pre className={styles.codeBlock}>
                    {typeof effective?.requestBodyPreview === "string"
                      ? effective.requestBodyPreview
                      : effective?.requestBodyPreview != null
                      ? JSON.stringify(effective.requestBodyPreview, null, 2)
                      : ""}
                  </pre>
                </div>
              ) : (
                <div className={styles.emptyNote}>No request body</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
