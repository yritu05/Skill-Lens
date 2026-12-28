import { create } from "zustand";

declare global {
    interface Window {
        puter: {
            auth: {
                getUser: () => Promise<PuterUser>;
                isSignedIn: () => Promise<boolean>;
                signIn: () => Promise<void>;
                signOut: () => Promise<void>;
            };
            fs: {
                write: (path: string, data: string | File | Blob) => Promise<File | undefined>;
                read: (path: string) => Promise<Blob>;
                upload: (file: File[] | Blob[]) => Promise<FSItem>;
                delete: (path: string) => Promise<void>;
                readdir: (path: string) => Promise<FSItem[] | undefined>;
            };
            ai: {
                chat: (prompt: string | ChatMessage[], img?: string | PuterChatOptions, test?: boolean, opts?: PuterChatOptions) => Promise<Object>;
                img2txt: (image: string | File | Blob, test?: boolean) => Promise<string>;
            };
            kv: {
                get: (key: string) => Promise<string | null>;
                set: (key: string, val: string) => Promise<boolean>;
                delete: (key: string) => Promise<boolean>;
                list: (pattern: string, returnValues?: boolean) => Promise<string[] | KVItem[]>;
                flush: () => Promise<boolean>;
            };
        };
    }
}

interface PuterStore {
    isLoading: boolean;
    error: string | null;
    puterReady: boolean;
    auth: {
        user: PuterUser | null;
        isAuthenticated: boolean;
        signIn: () => Promise<void>;
        signOut: () => Promise<void>;
        refreshUser: () => Promise<void>;
        checkAuthStatus: () => Promise<boolean>;
        getUser: () => PuterUser | null;
    };
    fs: {
        write: (path: string, data: string | File | Blob) => Promise<File | undefined>;
        read: (path: string) => Promise<Blob | undefined>;
        upload: (files: File[] | Blob[]) => Promise<FSItem | undefined>;
        delete: (path: string) => Promise<void>;
        readDir: (path: string) => Promise<FSItem[] | undefined>;
    };
    ai: {
        chat: (prompt: string | ChatMessage[], img?: string | PuterChatOptions, test?: boolean, opts?: PuterChatOptions) => Promise<AIResponse | undefined>;
        feedback: (path: string, message: string) => Promise<AIResponse | undefined>;
        img2txt: (image: string | File | Blob, test?: boolean) => Promise<string | undefined>;
    };
    kv: {
        get: (key: string) => Promise<string | null | undefined>;
        set: (key: string, val: string) => Promise<boolean | undefined>;
        delete: (key: string) => Promise<boolean | undefined>;
        list: (pattern: string, returnValues?: boolean) => Promise<string[] | KVItem[] | undefined>;
        flush: () => Promise<boolean | undefined>;
    };
    init: () => void;
    clearError: () => void;
}

const getPuter = () => (typeof window !== "undefined" && window.puter ? window.puter : null);

export const usePuterStore = create<PuterStore>((set, get) => {
    const run = async <T>(fn: (p: typeof window.puter) => Promise<T>): Promise<T | undefined> => {
        const p = getPuter();
        if (!p) {
            set({ error: "Puter.js not available", isLoading: false });
            return undefined;
        }
        try {
            return await fn(p);
        } catch (err: any) {
            set({ error: err?.message || "Puter error", isLoading: false });
            return undefined;
        }
    };

    const updateAuth = (user: PuterUser | null) =>
        set((s) => ({ auth: { ...s.auth, user, isAuthenticated: !!user }, isLoading: false }));

    return {
        isLoading: true,
        error: null,
        puterReady: false,
        auth: {
            user: null,
            isAuthenticated: false,
            signIn: async () => {
                set({ isLoading: true, error: null });
                await run(async (p) => {
                    await p.auth.signIn();
                    updateAuth(await p.auth.getUser());
                });
            },
            signOut: async () => {
                set({ isLoading: true, error: null });
                await run((p) => p.auth.signOut());
                updateAuth(null);
            },
            refreshUser: async () => {
                await run(async (p) => updateAuth(await p.auth.getUser()));
            },
            checkAuthStatus: async () => {
                set({ isLoading: true, error: null });
                const ok = await run(async (p) => {
                    const signed = await p.auth.isSignedIn();
                    if (signed) {
                        updateAuth(await p.auth.getUser());
                        return true;
                    }
                    updateAuth(null);
                    return false;
                });
                return !!ok;
            },
            getUser: () => get().auth.user,
        },
        fs: {
            write: (path, data) => run((p) => p.fs.write(path, data)),
            read: (path) => run((p) => p.fs.read(path)),
            upload: (files) => run((p) => p.fs.upload(files)),
            delete: (path) => run((p) => p.fs.delete(path)) as Promise<void>,
            readDir: (path) => run((p) => p.fs.readdir(path)),
        },
        ai: {
            chat: (prompt, img, test, opts) => run((p) => p.ai.chat(prompt, img, test, opts) as Promise<AIResponse>),
            feedback: (path, message) =>
                run(
                    (p) =>
                        p.ai.chat(
                            [{ role: "user", content: [{ type: "file", puter_path: path }, { type: "text", text: message }] }],
                            { model: "claude-sonnet-4-6" }
                        ) as Promise<AIResponse>
                ),
            img2txt: (img, test) => run((p) => p.ai.img2txt(img, test)),
        },
        kv: {
            get: (key) => run((p) => p.kv.get(key)),
            set: (key, val) => run((p) => p.kv.set(key, val)),
            delete: (key) => run((p) => p.kv.delete(key)),
            list: (pattern, returnValues = false) => run((p) => p.kv.list(pattern, returnValues)),
            flush: () => run((p) => p.kv.flush()),
        },
        init: () => {
            const check = () => {
                if (getPuter()) {
                    set({ puterReady: true });
                    get().auth.checkAuthStatus();
                    return true;
                }
                return false;
            };
            if (check()) return;
            const timer = setInterval(() => { if (check()) clearInterval(timer); }, 100);
            setTimeout(() => clearInterval(timer), 10000);
        },
        clearError: () => set({ error: null }),
    };
});