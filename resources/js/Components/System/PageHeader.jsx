import { Link } from '@inertiajs/react';

export default function PageHeader({ title, breadcrumbs = [], actions = null }) {
    return (
        <header className="flex items-start justify-between gap-4">
            <div>
                <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>

                <nav aria-label="Breadcrumb" className="mt-1">
                    <ol className="flex flex-wrap items-center gap-2 text-sm text-gray-500">
                        {breadcrumbs.map((item, index) => {
                            const isLast = index === breadcrumbs.length - 1;

                            return (
                                <li key={`${item.label}-${index}`} className="flex items-center gap-2">
                                    {item.href && !isLast ? (
                                        <Link href={item.href} className="hover:text-gray-700">
                                            {item.label}
                                        </Link>
                                    ) : (
                                        <span className={isLast ? 'font-medium text-accent' : ''}>{item.label}</span>
                                    )}

                                    {!isLast ? <span>/</span> : null}
                                </li>
                            );
                        })}
                    </ol>
                </nav>
            </div>

            {actions ? <div className="self-center flex items-center gap-2">{actions}</div> : null}
        </header>
    );
}
