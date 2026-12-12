import { Flex, Background } from '@/once-ui/components'
import { Footer } from '@/app/components/Footer'
import { Header } from '@/app/components/Header'
import { effects } from '@/app/resources'

interface SiteShellProps {
	children: React.ReactNode;
}

/** Portfolio frame: background, header, content area and footer. */
export const SiteShell = ({ children }: SiteShellProps) => {
	return (
		<>
			<Background
				gradient={effects.gradient}
				dots={effects.dots}
				lines={effects.lines}/>
			<Flex
				fillWidth
				minHeight="16">
			</Flex>
			<Header/>
			<Flex
				zIndex={0}
				fillWidth paddingY="l" paddingX="l"
				justifyContent="center" flex={1}>
				<Flex
					justifyContent="center"
					fillWidth minHeight="0">
					{children}
				</Flex>
			</Flex>
			<Footer/>
		</>
	)
}
