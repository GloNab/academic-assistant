export declare function loadStore(): void;
export declare function saveStore(): void;
export declare function addEntry(id: string, text: string, group?: string, type?: string): void;
export declare function search(query: string, studentGroup?: string, topK?: number): Array<{
    id: string;
    text: string;
    score: number;
    group: string;
    type: string;
}>;
//# sourceMappingURL=vectorStore.d.ts.map