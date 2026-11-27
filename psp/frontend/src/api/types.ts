// Oblik podataka koje vraća PSP bekend

export interface PaymentMethod {
  id: string;
  code: string;
  name: string;
}

export interface ClientMerchant {
  id: string;
  merchantId: string;
  name: string;
  status: string;
  apiKeyPrefix: string;
}

export interface ClientUser {
  id: string;
  email: string;
  role: string;
}

export interface Client {
  id: string;
  name: string;
  contactEmail: string;
  status: string;
  merchants: ClientMerchant[];
  users: ClientUser[];
}

export interface MerchantWithMethods {
  id: string;
  merchantId: string;
  name: string;
  client: { name: string };
  methods: {
    active: boolean;
    paymentMethod: { code: string; name: string };
  }[];
}