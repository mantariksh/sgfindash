import { ClerkProvider } from '@clerk/tanstack-react-start';

export default function AppClerkProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	// In TanStack Start the publishable key is read server-side from
	// CLERK_PUBLISHABLE_KEY and passed through to the client during SSR, so it
	// does not need to be supplied as a prop here.
	return <ClerkProvider afterSignOutUrl="/">{children}</ClerkProvider>;
}
