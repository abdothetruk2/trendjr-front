import React, { useEffect, useRef, useState } from 'react';
import { EditorState, Compartment } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  highlightSpecialChars,
  hoverTooltip,
  placeholder as cmPlaceholder,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands';
import {
  bracketMatching,
  foldGutter,
  foldKeymap,
  indentOnInput,
  syntaxHighlighting,
  defaultHighlightStyle,
} from '@codemirror/language';
import {
  autocompletion,
  closeBrackets,
  closeBracketsKeymap,
  completionKeymap,
  startCompletion,
} from '@codemirror/autocomplete';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { javascript } from '@codemirror/lang-javascript';
import { css as cssLang } from '@codemirror/lang-css';
import { html as htmlLang } from '@codemirror/lang-html';
import { json as jsonLang } from '@codemirror/lang-json';
import { oneDark } from '@codemirror/theme-one-dark';
import { Copy, Check, WrapText, Sparkles } from 'lucide-react';
import {
  getJsReactCompletions,
  getTailwindCompletions,
  isInsideTailwindClassContext,
  lookupTailwindCss,
} from '../../utils/codeIntelligence';

function languageExtensionFor(lang) {
  switch (lang) {
    case 'css':
      return cssLang();
    case 'html':
      return htmlLang();
    case 'json':
      return jsonLang();
    case 'tailwind':
      return [];
    case 'jsx':
    case 'react':
    case 'js':
    default:
      return javascript({ jsx: true, typescript: true });
  }
}

function createIntelliSenseSource(language) {
  return (context) => {
    const line = context.state.doc.lineAt(context.pos);
    const textBefore = line.text.slice(0, context.pos - line.from);

    // 1. Tailwind CSS IntelliSense inside className / class / addClass / @apply / tailwind mode
    if (isInsideTailwindClassContext(textBefore, language)) {
      const tokenMatch = textBefore.match(/[a-zA-Z0-9_\-:/.[\]#!]+$/);
      const prefix = tokenMatch ? tokenMatch[0] : '';
      const from = context.pos - prefix.length;
      if (!prefix && !context.explicit) return null;
      const options = getTailwindCompletions(prefix, 40).map((item) => ({
        label: item.label,
        type: item.type,
        detail: item.detail,
        info: item.info,
        boost: item.boost,
        _twColor: item.color,
      }));
      if (!options.length) return null;
      return {
        from,
        options,
        validFor: /^[a-zA-Z0-9_\-:/.[\]#!]*$/,
      };
    }

    if (language === 'json' || language === 'css') {
      return null;
    }

    // 2. JS / React / JSX / jQuery / TrendGr SDK IntelliSense
    const dotMatch = textBefore.match(/(TrendGr|React|\$\([^)]*\)|\$[a-zA-Z_]\w*)\.(\w*)$/);
    if (dotMatch) {
      const prefix = dotMatch[2] || '';
      const from = context.pos - prefix.length;
      const options = getJsReactCompletions(textBefore, prefix);
      if (!options.length) return null;
      return {
        from,
        options,
        validFor: /^\w*$/,
      };
    }

    const word = context.matchBefore(/[a-zA-Z_$][\w$]*/);
    if (!word || (word.from === word.to && !context.explicit)) return null;
    const options = getJsReactCompletions(textBefore, word.text);
    if (!options.length) return null;
    return {
      from: word.from,
      options,
      validFor: /^[a-zA-Z_$][\w$]*$/,
    };
  };
}

function createTailwindHoverTooltip() {
  return hoverTooltip((view, pos) => {
    const line = view.state.doc.lineAt(pos);
    const offset = pos - line.from;
    const text = line.text;
    let start = offset;
    let end = offset;
    const isTokenChar = (ch) => /[a-zA-Z0-9_\-:/.[\]#!]/.test(ch);
    while (start > 0 && isTokenChar(text[start - 1])) start -= 1;
    while (end < text.length && isTokenChar(text[end])) end += 1;
    if (start === end) return null;
    const token = text.slice(start, end);
    const match = lookupTailwindCss(token);
    if (!match) return null;

    return {
      pos: line.from + start,
      end: line.from + end,
      above: true,
      create() {
        const dom = document.createElement('div');
        dom.style.cssText =
          'background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:6px 10px;font-family:ui-monospace,SFMono-Regular,monospace;font-size:11px;line-height:1.45;box-shadow:0 10px 25px rgba(0,0,0,0.45);max-width:320px;';

        const head = document.createElement('div');
        head.style.cssText = 'display:flex;align-items:center;gap:6px;margin-bottom:4px;font-weight:700;color:#38bdf8;';
        if (match.color && match.color !== 'transparent') {
          const swatch = document.createElement('span');
          swatch.style.cssText = `display:inline-block;width:10px;height:10px;border-radius:2px;border:1px solid rgba(255,255,255,0.3);background:${match.color};flex-shrink:0;`;
          head.appendChild(swatch);
        }
        const title = document.createElement('span');
        title.textContent = `.${match.cls}`;
        head.appendChild(title);

        const body = document.createElement('pre');
        body.style.cssText = 'margin:0;white-space:pre-wrap;color:#cbd5e1;font-size:11px;';
        body.textContent = match.css;

        dom.appendChild(head);
        dom.appendChild(body);
        return { dom };
      },
    };
  });
}

const IDE_THEME = EditorView.theme({
  '&': {
    backgroundColor: '#0d1117',
    color: '#e6edf3',
    fontSize: '12.5px',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    height: '100%',
  },
  '.cm-scroller': {
    overflow: 'auto',
    lineHeight: '1.6',
  },
  '.cm-gutters': {
    backgroundColor: '#0d1117',
    color: '#6e7681',
    borderRight: '1px solid #1f2937',
    paddingRight: '4px',
  },
  '.cm-activeLineGutter': {
    backgroundColor: '#161b22',
    color: '#c9d1d9',
  },
  '.cm-activeLine': {
    backgroundColor: 'rgba(56, 139, 253, 0.08)',
  },
  '.cm-tooltip.cm-tooltip-autocomplete': {
    backgroundColor: '#161b22',
    border: '1px solid #30363d',
    borderRadius: '8px',
    boxShadow: '0 12px 32px rgba(0,0,0,0.5)',
    overflow: 'hidden',
    zIndex: '2147483647',
  },
  '.cm-tooltip-autocomplete > ul': {
    maxHeight: '220px',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontSize: '11.5px',
  },
  '.cm-tooltip-autocomplete > ul > li': {
    padding: '4px 8px',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': {
    backgroundColor: '#2d1a47',
    color: '#ffffff',
  },
  '.cm-completionDetail': {
    marginLeft: 'auto',
    color: '#8b949e',
    fontSize: '10.5px',
    maxWidth: '180px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  '.cm-completionInfo': {
    backgroundColor: '#0d1117',
    border: '1px solid #30363d',
    borderRadius: '8px',
    color: '#c9d1d9',
    padding: '6px 10px',
    fontSize: '11px',
    maxWidth: '280px',
  },
});

const LANG_LABELS = {
  jsx: 'JS / React JSX + Tailwind',
  react: 'React JSX + Tailwind',
  js: 'JavaScript + TrendGr SDK',
  tailwind: 'Tailwind CSS IntelliSense',
  css: 'CSS + Tailwind @apply',
  html: 'HTML + Tailwind',
  json: 'JSON Config',
};

export default function ProCodeEditor({
  value = '',
  onChange,
  language = 'jsx',
  readOnly = false,
  height = '280px',
  placeholder = '',
  filename = '',
  onRun,
  testId = 'pro-code-editor',
}) {
  const hostRef = useRef(null);
  const viewRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  const langCompRef = useRef(new Compartment());
  const readOnlyCompRef = useRef(new Compartment());
  const wrapCompRef = useRef(new Compartment());
  const [wrap, setWrap] = useState(true);
  const [copied, setCopied] = useState(false);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });

  onChangeRef.current = onChange;
  onRunRef.current = onRun;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    const completionExt = autocompletion({
      activateOnTyping: true,
      maxRenderedOptions: 40,
      override: [createIntelliSenseSource(language)],
      addToOptions: [
        {
          render(completion) {
            if (!completion._twColor) return null;
            const swatch = document.createElement('span');
            swatch.style.cssText =
              completion._twColor === 'transparent'
                ? 'display:inline-block;width:10px;height:10px;border-radius:2px;border:1px solid #64748b;background:repeating-conic-gradient(#475569 0% 25%, #1e293b 0% 50%) 50% / 6px 6px;flex-shrink:0;'
                : `display:inline-block;width:10px;height:10px;border-radius:2px;border:1px solid rgba(255,255,255,0.3);background:${completion._twColor};flex-shrink:0;`;
            return swatch;
          },
          position: 20,
        },
      ],
    });

    const state = EditorState.create({
      doc: String(value ?? ''),
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightSpecialChars(),
        history(),
        foldGutter(),
        drawSelection(),
        indentOnInput(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        bracketMatching(),
        closeBrackets(),
        highlightActiveLine(),
        highlightSelectionMatches(),
        oneDark,
        IDE_THEME,
        createTailwindHoverTooltip(),
        langCompRef.current.of([languageExtensionFor(language), completionExt]),
        readOnlyCompRef.current.of(EditorState.readOnly.of(readOnly)),
        wrapCompRef.current.of(wrap ? EditorView.lineWrapping : []),
        placeholder ? cmPlaceholder(placeholder) : [],
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              if (onRunRef.current) {
                onRunRef.current();
                return true;
              }
              return false;
            },
          },
          ...closeBracketsKeymap,
          ...defaultKeymap,
          ...searchKeymap,
          ...historyKeymap,
          ...foldKeymap,
          ...completionKeymap,
          indentWithTab,
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const next = update.state.doc.toString();
            onChangeRef.current?.(next);
          }
          if (update.selectionSet || update.docChanged) {
            const head = update.state.selection.main.head;
            const lineInfo = update.state.doc.lineAt(head);
            setCursor({ line: lineInfo.number, col: head - lineInfo.from + 1 });
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: host });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [language]);

  // Sync external value changes without breaking typing cursor
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    const target = String(value ?? '');
    if (current !== target) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: target },
      });
    }
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: readOnlyCompRef.current.reconfigure(EditorState.readOnly.of(readOnly)),
    });
  }, [readOnly]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: wrapCompRef.current.reconfigure(wrap ? EditorView.lineWrapping : []),
    });
  }, [wrap]);

  const handleCopy = () => {
    navigator.clipboard?.writeText(String(value ?? ''));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  const triggerIntelliSense = () => {
    const view = viewRef.current;
    if (!view) return;
    view.focus();
    startCompletion(view);
  };

  return (
    <div
      data-testid={testId}
      className="flex flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-[#0d1117] text-slate-200"
    >
      {/* Compact IDE Header Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-[#161b22] px-3 py-1.5 text-[11px]">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-mono font-semibold text-slate-200">
            {filename || LANG_LABELS[language] || 'Code Editor'}
          </span>
          <span className="hidden text-slate-500 sm:inline">·</span>
          <span className="hidden truncate text-slate-400 sm:inline">
            {LANG_LABELS[language] || language}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!readOnly && (
            <button
              type="button"
              onClick={triggerIntelliSense}
              title="Trigger IntelliSense (Ctrl+Space)"
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10.5px] font-semibold text-sky-300 transition-colors hover:border-sky-500/60 hover:bg-slate-800 whitespace-nowrap"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>IntelliSense</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setWrap((w) => !w)}
            title="Toggle word wrap"
            className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10.5px] transition-colors ${
              wrap
                ? 'border-slate-600 bg-slate-800 text-slate-200'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <WrapText className="h-3 w-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            title="Copy code"
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/70 px-2 py-0.5 text-[10.5px] font-medium text-slate-300 transition-colors hover:bg-slate-700 whitespace-nowrap"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* CodeMirror 6 Mount Surface */}
      <div
        ref={hostRef}
        style={{ height, minHeight: height }}
        className="w-full overflow-hidden"
      />

      {/* IDE Status Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-800 bg-[#161b22] px-3 py-1 font-mono text-[10.5px] text-slate-400">
        <span className="truncate">
          {readOnly ? 'Read-Only Live View · Ctrl+F Search' : 'Ctrl+Space IntelliSense · Hover Tailwind class for CSS · Ctrl+F Search'}
        </span>
        <span className="shrink-0 tabular-nums text-slate-400">
          Ln {cursor.line}, Col {cursor.col}
        </span>
      </div>
    </div>
  );
}
