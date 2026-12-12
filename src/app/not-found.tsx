import { Flex, Heading, Text } from "@/once-ui/components";
import { SiteShell } from "@/app/components";

export default function NotFound() {
    return (
        <SiteShell>
        <Flex
            as="section"
            direction="column" alignItems="center">
            <Text
                marginBottom="s"
                variant="display-strong-xl">
                404
            </Text>
            <Heading
                marginBottom="l"
                variant="display-strong-xs">
                Page Not Found
            </Heading>
            <Text
                onBackground="neutral-weak">
                The page you are looking for does not exist.
            </Text>
        </Flex>
        </SiteShell>
    )
}