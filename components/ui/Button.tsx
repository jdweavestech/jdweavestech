import type { ComponentPropsWithoutRef, ReactNode } from "react";
import styles from "./Button.module.css";

type Variant = "primary" | "secondary";

/** Which way the icon points. The hover animation moves it the same way. */
type IconDirection = "right" | "down" | "up-right";

type CommonProps = {
    variant?: Variant;
    icon?: ReactNode;
    iconDirection?: IconDirection;
    children: ReactNode;
    className?: string;
};

type LinkProps = CommonProps & { href: string } & Omit<ComponentPropsWithoutRef<"a">, "href" | "className" | "children">;
type ButtonProps = CommonProps & { href?: undefined } & Omit<ComponentPropsWithoutRef<"button">, "className" | "children">;

/** One button shape for the whole site: square corners, solid fill, optional trailing icon. */
export function Button(props: LinkProps | ButtonProps) {
    const { variant = "primary", icon, iconDirection = "right", children, className } = props;
    const classes = [styles.button, styles[variant], className].filter(Boolean).join(" ");
    // On hover the icon leaves in the direction it points and a copy arrives from behind it.
    const content = (
        <>
            <span>{children}</span>
            {icon ? (
                <span className={styles.icon} data-dir={iconDirection} aria-hidden="true">
                    <span className={styles.iconOut}>{icon}</span>
                    <span className={styles.iconIn}>{icon}</span>
                </span>
            ) : null}
        </>
    );

    if (props.href !== undefined) {
        const { variant: _v, icon: _i, iconDirection: _d, children: _c, className: _cn, ...rest } = props;
        return (
            <a {...rest} className={classes}>
                {content}
            </a>
        );
    }
    const { variant: _v, icon: _i, iconDirection: _d, children: _c, className: _cn, type = "button", ...rest } = props;
    return (
        <button {...rest} type={type} className={classes}>
            {content}
        </button>
    );
}
