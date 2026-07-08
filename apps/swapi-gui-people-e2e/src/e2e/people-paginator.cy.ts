describe('swapi-gui-people: PeoplePaginator component', () => {
  it('should allow going back and forth', () => {
    const count = 12;
    const perPage = 4;

    cy.visit(`/iframe.html?id=peoplepaginator--primary&args=count:${count};perPage:${perPage}`);
    cy.get(':nth-child(3) > button').click();
    cy.get(':nth-child(3) > button').click();
    cy.get(':nth-child(3) > button').should('be.disabled');
    cy.get(':nth-child(2) > button').click();
    cy.get(':nth-child(2) > button').click();
    cy.get(':nth-child(2) > button').should('be.disabled');
  });
});
