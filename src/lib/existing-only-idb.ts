/** Refuse initialization on the actual request, including deletion/open races. */
export function existingOnly(factory: IDBFactory): IDBFactory {
  return {
    open(name: string, version?: number) {
      const request = factory.open(name, version);
      request.addEventListener(
        'upgradeneeded',
        event => {
          event.stopImmediatePropagation();
          try {
            request.transaction!.abort();
          } finally {
            request.result.close();
          }
        },
        { once: true }
      );
      return request;
    },
  } as IDBFactory;
}
