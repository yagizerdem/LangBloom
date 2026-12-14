import { createContext, useContext, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "./theme-provider";

type BaseProviderProps = {
  children: ReactNode;
};

type BaseProviderState = Record<string, never>;

const BaseProviderContext = createContext<BaseProviderState | undefined>(
  undefined,
);

export function BaseProvider({ children }: BaseProviderProps) {
  // Created once per app (not per render); keeps the query cache stable.
  const [queryClient] = useState(() => new QueryClient());

  const value: BaseProviderState = {};

  return (
    <BaseProviderContext.Provider value={value}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>{children}</ThemeProvider>
      </QueryClientProvider>
    </BaseProviderContext.Provider>
  );
}

export function useBase() {
  const context = useContext(BaseProviderContext);

  if (context === undefined) {
    throw new Error("useBase must be used within a BaseProvider");
  }

  return context;
}
