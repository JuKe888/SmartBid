declare module 'react-native-paystack-webview' {
  import * as React from 'react';
    import { ViewProps } from 'react-native';

  export interface PaystackWebViewProps extends ViewProps {
    paystackKey: string;
    billingEmail: string;
    amount: number;
    currency?: string;
    reference?: string;
    activityIndicatorColor?: string;
    onSuccess: (res: any) => void;
    onCancel: () => void;
    autoStart?: boolean;
    showPayButton?: boolean;
    buttonText?: string;
    channels?: string[];
  }

  const PaystackWebView: React.FC<PaystackWebViewProps>;
  export default PaystackWebView;
}
