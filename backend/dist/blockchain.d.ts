import { createPublicClient, createWalletClient, type Address } from "viem";
export declare const ROLE_MANAGER_ABI: readonly [{
    readonly name: "grantProfessor";
    readonly type: "function";
    readonly stateMutability: "nonpayable";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
    }];
    readonly outputs: readonly [];
}, {
    readonly name: "grantStudent";
    readonly type: "function";
    readonly stateMutability: "nonpayable";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
    }];
    readonly outputs: readonly [];
}, {
    readonly name: "assignRole";
    readonly type: "function";
    readonly stateMutability: "nonpayable";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
    }, {
        readonly name: "role";
        readonly type: "string";
    }];
    readonly outputs: readonly [];
}, {
    readonly name: "assignGroup";
    readonly type: "function";
    readonly stateMutability: "nonpayable";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
    }, {
        readonly name: "group";
        readonly type: "string";
    }];
    readonly outputs: readonly [];
}, {
    readonly name: "getRole";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "string";
    }];
}, {
    readonly name: "getGroup";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "string";
    }];
}, {
    readonly name: "isProfessor";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "bool";
    }];
}, {
    readonly name: "isStudent";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [{
        readonly name: "account";
        readonly type: "address";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "bool";
    }];
}, {
    readonly name: "hasRole";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [{
        readonly name: "role";
        readonly type: "bytes32";
    }, {
        readonly name: "account";
        readonly type: "address";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "bool";
    }];
}, {
    readonly name: "DEFAULT_ADMIN_ROLE";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "bytes32";
    }];
}];
export declare const ANNOUNCEMENT_LOG_ABI: readonly [{
    readonly name: "publish";
    readonly type: "function";
    readonly stateMutability: "nonpayable";
    readonly inputs: readonly [{
        readonly name: "contentHash";
        readonly type: "bytes32";
    }, {
        readonly name: "category";
        readonly type: "string";
    }, {
        readonly name: "targetGroup";
        readonly type: "string";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
    }];
}, {
    readonly name: "getAnnouncement";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [{
        readonly name: "id";
        readonly type: "uint256";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "tuple";
        readonly components: readonly [{
            readonly name: "id";
            readonly type: "uint256";
        }, {
            readonly name: "contentHash";
            readonly type: "bytes32";
        }, {
            readonly name: "category";
            readonly type: "string";
        }, {
            readonly name: "targetGroup";
            readonly type: "string";
        }, {
            readonly name: "author";
            readonly type: "address";
        }, {
            readonly name: "timestamp";
            readonly type: "uint256";
        }];
    }];
}, {
    readonly name: "verify";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [{
        readonly name: "id";
        readonly type: "uint256";
    }, {
        readonly name: "hash";
        readonly type: "bytes32";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "bool";
    }];
}, {
    readonly name: "announcementCount";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
    }];
}, {
    readonly name: "grantRole";
    readonly type: "function";
    readonly stateMutability: "nonpayable";
    readonly inputs: readonly [{
        readonly name: "role";
        readonly type: "bytes32";
    }, {
        readonly name: "account";
        readonly type: "address";
    }];
    readonly outputs: readonly [];
}];
export declare const ACKNOWLEDGMENT_LOG_ABI: readonly [{
    readonly name: "acknowledge";
    readonly type: "function";
    readonly stateMutability: "nonpayable";
    readonly inputs: readonly [{
        readonly name: "announcementId";
        readonly type: "uint256";
    }];
    readonly outputs: readonly [];
}, {
    readonly name: "hasAcknowledged";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [{
        readonly name: "announcementId";
        readonly type: "uint256";
    }, {
        readonly name: "student";
        readonly type: "address";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "bool";
    }];
}, {
    readonly name: "getAcknowledgers";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [{
        readonly name: "announcementId";
        readonly type: "uint256";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "address[]";
    }];
}];
export declare const DOCUMENT_REGISTRY_ABI: readonly [{
    readonly name: "register";
    readonly type: "function";
    readonly stateMutability: "nonpayable";
    readonly inputs: readonly [{
        readonly name: "fileHash";
        readonly type: "bytes32";
    }, {
        readonly name: "filename";
        readonly type: "string";
    }, {
        readonly name: "targetGroup";
        readonly type: "string";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
    }];
}, {
    readonly name: "getDocument";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [{
        readonly name: "id";
        readonly type: "uint256";
    }];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "tuple";
        readonly components: readonly [{
            readonly name: "id";
            readonly type: "uint256";
        }, {
            readonly name: "fileHash";
            readonly type: "bytes32";
        }, {
            readonly name: "filename";
            readonly type: "string";
        }, {
            readonly name: "targetGroup";
            readonly type: "string";
        }, {
            readonly name: "uploader";
            readonly type: "address";
        }, {
            readonly name: "timestamp";
            readonly type: "uint256";
        }];
    }];
}, {
    readonly name: "documentCount";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [];
    readonly outputs: readonly [{
        readonly name: "";
        readonly type: "uint256";
    }];
}, {
    readonly name: "grantRole";
    readonly type: "function";
    readonly stateMutability: "nonpayable";
    readonly inputs: readonly [{
        readonly name: "role";
        readonly type: "bytes32";
    }, {
        readonly name: "account";
        readonly type: "address";
    }];
    readonly outputs: readonly [];
}, {
    readonly name: "verifyDocument";
    readonly type: "function";
    readonly stateMutability: "view";
    readonly inputs: readonly [{
        readonly name: "fileHash";
        readonly type: "bytes32";
    }];
    readonly outputs: readonly [{
        readonly name: "exists";
        readonly type: "bool";
    }, {
        readonly name: "id";
        readonly type: "uint256";
    }, {
        readonly name: "filename";
        readonly type: "string";
    }];
}];
export declare const HARDHAT_PRIVATE_KEYS: `0x${string}`[];
export declare const HARDHAT_ADDRESSES: Address[];
export type WalletClient = ReturnType<typeof createWalletClient>;
export type PublicClient = ReturnType<typeof createPublicClient>;
export type BlockchainState = {
    roleManagerAddress: Address;
    announcementLogAddress: Address;
    acknowledgmentLogAddress: Address;
    documentRegistryAddress: Address;
    publicClient: PublicClient;
    walletClients: WalletClient[];
};
export declare function initBlockchain(): Promise<BlockchainState>;
export declare function getState(): BlockchainState;
//# sourceMappingURL=blockchain.d.ts.map