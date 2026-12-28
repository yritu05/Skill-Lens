import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { usePuterStore } from "~/lib/puter";

export default function WipeApp() {
    const { auth, isLoading, error, fs, kv } = usePuterStore();
    const navigate = useNavigate();
    const [files, setFiles] = useState<FSItem[]>([]);

    const loadFiles = async () => {
        const list = (await fs.readDir("./")) as FSItem[];
        setFiles(list || []);
    };

    useEffect(() => { loadFiles(); }, []);
    useEffect(() => {
        if (!isLoading && !auth.isAuthenticated) navigate("/auth?next=/wipe");
    }, [isLoading, auth.isAuthenticated]);

    const handleWipe = async () => {
        await Promise.all(files.map((f) => fs.delete(f.path)));
        await kv.flush();
        loadFiles();
    };

    if (isLoading) return <div className="p-8 text-sm">Loading...</div>;
    if (error) return <div className="p-8 text-sm text-red-500">Error: {error}</div>;

    return (
        <div className="p-8 max-w-lg mx-auto space-y-4">
            <h1 className="text-xl font-bold">Wipe App Data</h1>
            <p className="text-xs text-gray-500">User: {auth.user?.username || "Guest"}</p>
            <div className="border rounded-xl p-3 space-y-1 text-xs max-h-48 overflow-y-auto">
                {files.map((f) => <div key={f.id} className="text-gray-700">{f.name}</div>)}
                {files.length === 0 && <p className="text-gray-400">No files found.</p>}
            </div>
            <button onClick={handleWipe} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer">
                Wipe All Data
            </button>
        </div>
    );
}